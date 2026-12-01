/* ANOTAÇÃO DO PROJETO
 * EXECUTOR DE MIGRAÇÕES: identifica versões já aplicadas e executa somente as mudanças de esquema que ainda faltam.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import * as initialSchema from './migrations/001_initial_schema.js';
import * as securitySessions from './migrations/002_security_sessions.js';
import * as financialAuditIntegrity from './migrations/003_financial_audit_integrity.js';

const migrations = [initialSchema, securitySessions, financialAuditIntegrity]
  .sort((a, b) => a.version - b.version);

export function runMigrations(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const applied = new Set(db.prepare('SELECT version FROM schema_migrations').all().map((row) => row.version));
  for (const migration of migrations) {
    if (applied.has(migration.version)) continue;
    db.transaction(() => {
      migration.up(db);
      db.prepare('INSERT INTO schema_migrations (version, name) VALUES (?, ?)').run(migration.version, migration.name);
    })();
  }
  return db.prepare('SELECT version, name, applied_at AS appliedAt FROM schema_migrations ORDER BY version').all();
}
