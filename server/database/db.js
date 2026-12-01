/* ANOTAÇÃO DO PROJETO
 * CAMADA DE ACESSO A DADOS: seleciona PostgreSQL ou SQLite, padroniza consultas e transações e protege o banco de testes contra o uso do arquivo padrão.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import Database from 'better-sqlite3';
import { AsyncLocalStorage } from 'node:async_hooks';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runMigrations } from './migrate.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const defaultDatabasePath = path.join(currentDir, 'ewallet.sqlite');
const configuredDatabasePath = process.env.EWALLET_DB_PATH;
export const isPostgres = Boolean(process.env.DATABASE_URL);
const transactionContext = new AsyncLocalStorage();
let db = null;
let pool = null;

if (isPostgres) {
  const { Pool, types } = await import('pg');
  types.setTypeParser(20, Number);
  const connectionUrl = new URL(process.env.DATABASE_URL);
  connectionUrl.searchParams.delete('sslmode');
  connectionUrl.searchParams.delete('channel_binding');
  pool = new Pool({
    connectionString: connectionUrl.toString(),
    enableChannelBinding: true,
    max: Number(process.env.DB_POOL_MAX || 5),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    ssl: { rejectUnauthorized: true }
  });
  pool.on('error', (error) => console.error('Erro inesperado no pool PostgreSQL:', error.message));
} else {
  if (process.env.NODE_ENV === 'test') {
    if (!configuredDatabasePath) throw new Error('EWALLET_DB_PATH é obrigatório em testes. O banco padrão nunca pode ser usado em NODE_ENV=test.');
    if (path.resolve(configuredDatabasePath) === path.resolve(defaultDatabasePath)) throw new Error('O banco de produção não pode ser utilizado em NODE_ENV=test.');
  }
  const databasePath = configuredDatabasePath ? path.resolve(configuredDatabasePath) : defaultDatabasePath;
  db = new Database(databasePath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  runMigrations(db);
}

function toPostgresPlaceholders(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

function toSqlite(sql) {
  return sql.replace(/::int\b/gi, '').replace(/::text\b/gi, '').replace(/\s+FOR UPDATE\b/gi, '')
    .replace(/to_char\(occurred_at, 'YYYY-MM'\)/gi, "substr(occurred_at, 1, 7)")
    .replace(/lower\(description\) LIKE '%' \|\| lower\(\?\) \|\| '%'/gi, 'instr(lower(description), lower(?)) > 0')
    .replace(/lower\(category\) LIKE '%' \|\| lower\(\?\) \|\| '%'/gi, 'instr(lower(category), lower(?)) > 0');
}

export async function query(sql, params = []) {
  if (isPostgres) {
    const client = transactionContext.getStore() || pool;
    const result = await client.query(toPostgresPlaceholders(sql), params);
    return { rows: result.rows, rowCount: result.rowCount, lastInsertRowid: result.rows[0]?.id };
  }
  const statement = db.prepare(toSqlite(sql));
  const sqliteParams = params.map((value) => typeof value === 'boolean' ? Number(value) : value);
  if (/^\s*(SELECT|PRAGMA|WITH)/i.test(sql) || /\bRETURNING\b/i.test(sql)) {
    const rows = statement.all(...sqliteParams);
    return { rows, rowCount: rows.length, lastInsertRowid: rows[0]?.id };
  }
  const result = statement.run(...sqliteParams);
  return { rows: [], rowCount: result.changes, lastInsertRowid: result.lastInsertRowid };
}

export async function withTransaction(callback) {
  if (isPostgres) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await transactionContext.run(client, callback);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = await callback();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export async function initializeDatabase() {
  if (!isPostgres) return;
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY, name TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(734821907)');
    const { rows } = await client.query('SELECT version FROM schema_migrations');
    const applied = new Set(rows.map((row) => row.version));
    if (!applied.has(1)) {
      await client.query(POSTGRES_SCHEMA);
      await client.query('INSERT INTO schema_migrations (version, name) VALUES (1, $1)', ['postgres_initial_schema']);
    }
    if (!applied.has(2)) {
      await client.query('CREATE INDEX IF NOT EXISTS idx_sessions_user_expiry ON sessions(user_id, expires_at)');
      await client.query('INSERT INTO schema_migrations (version, name) VALUES (2, $1)', ['security_sessions']);
    }
    if (!applied.has(3)) {
      await client.query(POSTGRES_AUDIT_SCHEMA);
      await client.query('INSERT INTO schema_migrations (version, name) VALUES (3, $1)', ['financial_audit_integrity']);
    }
    await client.query('COMMIT');
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch { /* A conexão pode já ter sido encerrada. */ }
    throw error;
  } finally { client.release(); }
}

export async function closeDatabase() {
  if (pool) await pool.end();
  if (db?.open) db.close();
}

export default db;

const POSTGRES_SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY, full_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));
  CREATE TABLE IF NOT EXISTS wallets (
    id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    balance_cents BIGINT NOT NULL DEFAULT 0 CHECK(balance_cents >= 0), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS transactions (
    id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense')), amount_cents BIGINT NOT NULL CHECK(amount_cents > 0),
    description TEXT NOT NULL, category TEXT NOT NULL, occurred_at DATE NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS recurring_expenses (
    id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    description TEXT NOT NULL, category TEXT NOT NULL, amount_cents BIGINT NOT NULL CHECK(amount_cents > 0),
    kind TEXT NOT NULL CHECK(kind IN ('fixed', 'variable')), frequency TEXT NOT NULL CHECK(frequency IN ('weekly', 'monthly', 'yearly')),
    next_due_date DATE NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE TABLE IF NOT EXISTS budgets (
    id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category TEXT NOT NULL, month TEXT NOT NULL, limit_cents BIGINT NOT NULL CHECK(limit_cents > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(user_id, category, month)
  );
  CREATE TABLE IF NOT EXISTS savings_goals (
    id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL, target_cents BIGINT NOT NULL CHECK(target_cents > 0), saved_cents BIGINT NOT NULL DEFAULT 0 CHECK(saved_cents >= 0),
    target_date DATE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON transactions(user_id, occurred_at DESC, id DESC);
  CREATE INDEX IF NOT EXISTS idx_recurring_user_due ON recurring_expenses(user_id, active, next_due_date);
  CREATE INDEX IF NOT EXISTS idx_budgets_user_month ON budgets(user_id, month);
  CREATE INDEX IF NOT EXISTS idx_goals_user ON savings_goals(user_id, created_at DESC);
`;

const POSTGRES_AUDIT_SCHEMA = `
  CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT, details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE INDEX IF NOT EXISTS idx_audit_logs_user_created ON audit_logs(user_id, created_at DESC, id DESC);
  CREATE OR REPLACE FUNCTION ewallet_audit_trigger() RETURNS TRIGGER AS $$
  DECLARE event_action TEXT; event_user BIGINT; event_id TEXT; event_details JSONB;
  BEGIN
    event_user := CASE WHEN TG_OP = 'DELETE' THEN OLD.user_id ELSE NEW.user_id END;
    event_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.id::text ELSE NEW.id::text END;
    IF TG_TABLE_NAME = 'transactions' THEN
      event_action := 'transaction.created';
      event_details := jsonb_build_object('type', NEW.type, 'amountCents', NEW.amount_cents, 'description', NEW.description, 'category', NEW.category, 'occurredAt', NEW.occurred_at);
    ELSIF TG_TABLE_NAME = 'recurring_expenses' THEN
      IF TG_OP = 'INSERT' THEN event_action := 'recurring.created'; event_details := jsonb_build_object('description', NEW.description, 'amountCents', NEW.amount_cents, 'category', NEW.category);
      ELSIF TG_OP = 'DELETE' THEN event_action := 'recurring.deleted'; event_details := jsonb_build_object('description', OLD.description);
      ELSIF OLD.active IS DISTINCT FROM NEW.active THEN event_action := CASE WHEN NEW.active THEN 'recurring.activated' ELSE 'recurring.paused' END; event_details := jsonb_build_object('description', NEW.description);
      ELSE RETURN NEW; END IF;
    ELSIF TG_TABLE_NAME = 'budgets' THEN
      IF TG_OP = 'INSERT' THEN event_action := 'budget.saved'; event_details := jsonb_build_object('category', NEW.category, 'limitCents', NEW.limit_cents, 'month', NEW.month);
      ELSIF TG_OP = 'DELETE' THEN event_action := 'budget.deleted'; event_details := jsonb_build_object('category', OLD.category, 'month', OLD.month);
      ELSIF OLD.limit_cents IS DISTINCT FROM NEW.limit_cents THEN event_action := 'budget.updated'; event_details := jsonb_build_object('category', NEW.category, 'limitCents', NEW.limit_cents, 'month', NEW.month);
      ELSE RETURN NEW; END IF;
    ELSIF TG_TABLE_NAME = 'savings_goals' THEN
      IF TG_OP = 'INSERT' THEN event_action := 'goal.created'; event_details := jsonb_build_object('name', NEW.name, 'targetCents', NEW.target_cents);
      ELSIF TG_OP = 'DELETE' THEN event_action := 'goal.deleted'; event_details := jsonb_build_object('name', OLD.name, 'savedCents', OLD.saved_cents);
      ELSIF NEW.saved_cents > OLD.saved_cents THEN event_action := 'goal.contribution'; event_details := jsonb_build_object('name', NEW.name, 'addedCents', NEW.saved_cents - OLD.saved_cents, 'savedCents', NEW.saved_cents);
      ELSE RETURN NEW; END IF;
    END IF;
    INSERT INTO audit_logs(user_id, action, entity_type, entity_id, details_json)
    VALUES(event_user, event_action, CASE TG_TABLE_NAME WHEN 'transactions' THEN 'transaction' WHEN 'recurring_expenses' THEN 'recurring' WHEN 'budgets' THEN 'budget' ELSE 'goal' END, event_id, event_details);
    IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
  END; $$ LANGUAGE plpgsql;
  DROP TRIGGER IF EXISTS audit_transaction_insert ON transactions;
  CREATE TRIGGER audit_transaction_insert AFTER INSERT ON transactions FOR EACH ROW EXECUTE FUNCTION ewallet_audit_trigger();
  DROP TRIGGER IF EXISTS audit_recurring_events ON recurring_expenses;
  CREATE TRIGGER audit_recurring_events AFTER INSERT OR UPDATE OR DELETE ON recurring_expenses FOR EACH ROW EXECUTE FUNCTION ewallet_audit_trigger();
  DROP TRIGGER IF EXISTS audit_budget_events ON budgets;
  CREATE TRIGGER audit_budget_events AFTER INSERT OR UPDATE OR DELETE ON budgets FOR EACH ROW EXECUTE FUNCTION ewallet_audit_trigger();
  DROP TRIGGER IF EXISTS audit_goal_events ON savings_goals;
  CREATE TRIGGER audit_goal_events AFTER INSERT OR UPDATE OR DELETE ON savings_goals FOR EACH ROW EXECUTE FUNCTION ewallet_audit_trigger();
`;
