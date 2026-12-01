/* ANOTAÇÃO DO PROJETO
 * FERRAMENTA DE MIGRAÇÃO DE DADOS: copia dados do SQLite para PostgreSQL em modo controlado, com origem somente leitura, bloqueio se o destino já tiver usuários e conferência de registros.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import pg from 'pg';
import { initializeDatabase } from './db.js';

const { Pool, types } = pg;
types.setTypeParser(20, Number);
const here = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = process.env.EWALLET_DB_PATH || path.join(here, 'ewallet.sqlite');
if (!process.env.DATABASE_URL) throw new Error('Configure DATABASE_URL no ambiente local antes de importar.');
await initializeDatabase();
if (!fs.existsSync(sourcePath)) throw new Error(`Banco SQLite não encontrado: ${sourcePath}`);

const sqlite = new Database(sourcePath, { readonly: true, fileMustExist: true });
const connectionUrl = new URL(process.env.DATABASE_URL);
connectionUrl.searchParams.delete('sslmode');
connectionUrl.searchParams.delete('channel_binding');
const pool = new Pool({ connectionString: connectionUrl.toString(), enableChannelBinding: true, ssl: { rejectUnauthorized: true }, max: 1 });
const tables = [
  ['users', ['id', 'full_name', 'email', 'password_hash', 'created_at']],
  ['wallets', ['id', 'user_id', 'balance_cents', 'created_at']],
  ['sessions', ['id', 'user_id', 'expires_at', 'created_at']],
  ['transactions', ['id', 'user_id', 'type', 'amount_cents', 'description', 'category', 'occurred_at', 'created_at']],
  ['recurring_expenses', ['id', 'user_id', 'description', 'category', 'amount_cents', 'kind', 'frequency', 'next_due_date', 'active', 'created_at']],
  ['budgets', ['id', 'user_id', 'category', 'month', 'limit_cents', 'created_at']],
  ['savings_goals', ['id', 'user_id', 'name', 'target_cents', 'saved_cents', 'target_date', 'created_at']],
  ['audit_logs', ['id', 'user_id', 'action', 'entity_type', 'entity_id', 'details_json', 'created_at']]
];

try {
  const client = await pool.connect();
  try {
    const { rows: existing } = await client.query('SELECT COUNT(*)::int AS total FROM users');
    if (Number(existing[0].total) !== 0) {
      throw new Error('O Neon já contém usuários. Importação interrompida para não misturar ou sobrescrever dados.');
    }
    await client.query('BEGIN');
    sqlite.exec('BEGIN');
    const counts = {};
    for (const [table, columns] of tables) {
      const sourceRows = sqlite.prepare(`SELECT ${columns.join(', ')} FROM ${table} ORDER BY id`).all();
      counts[table] = sourceRows.length;
      for (const row of sourceRows) {
        const values = columns.map((column) => {
          const value = row[column];
          if (table === 'recurring_expenses' && column === 'active') return Boolean(value);
          if (table === 'audit_logs' && column === 'details_json') {
            try { return JSON.parse(value || '{}'); } catch { return {}; }
          }
          return value;
        });
        const placeholders = values.map((_, index) => `$${index + 1}`).join(', ');
        await client.query(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`, values);
      }
    }
    for (const [table] of tables.filter(([name]) => name !== 'sessions')) {
      await client.query(`SELECT setval(pg_get_serial_sequence('${table}', 'id'), GREATEST(COALESCE((SELECT MAX(id) FROM ${table}), 1), 1), EXISTS(SELECT 1 FROM ${table}))`);
    }
    for (const [table] of tables) {
      const { rows } = await client.query(`SELECT COUNT(*)::int AS total FROM ${table}`);
      if (Number(rows[0].total) !== counts[table]) throw new Error(`Conferência de quantidade falhou na tabela ${table}.`);
    }
    await client.query('COMMIT');
    console.log('Importação concluída. Registros copiados e conferidos:');
    for (const [table, count] of Object.entries(counts)) console.log(`- ${table}: ${count}`);
    console.log('O SQLite original permaneceu somente leitura e não foi alterado.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
} finally {
  sqlite.close();
  await pool.end();
}
