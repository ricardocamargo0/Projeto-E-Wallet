import Database from 'better-sqlite3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runMigrations } from './migrate.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const defaultDatabasePath = path.join(currentDir, 'ewallet.sqlite');
const configuredDatabasePath = process.env.EWALLET_DB_PATH;

if (process.env.NODE_ENV === 'test') {
  if (!configuredDatabasePath) {
    throw new Error('EWALLET_DB_PATH é obrigatório em testes. O banco padrão nunca pode ser usado em NODE_ENV=test.');
  }
  if (path.resolve(configuredDatabasePath) === path.resolve(defaultDatabasePath)) {
    throw new Error('O banco de produção não pode ser utilizado em NODE_ENV=test.');
  }
}

const databasePath = configuredDatabasePath ? path.resolve(configuredDatabasePath) : defaultDatabasePath;
const db = new Database(databasePath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
runMigrations(db);

export default db;
