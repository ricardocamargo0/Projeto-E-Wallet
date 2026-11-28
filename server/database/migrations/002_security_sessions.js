export const version = 2;
export const name = 'security_sessions';

export function up(db) {
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_sessions_user_expiry
      ON sessions(user_id, expires_at);
  `);
}
