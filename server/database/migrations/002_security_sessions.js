/* ANOTAÇÃO DO PROJETO
 * MIGRAÇÃO 002: adiciona a estrutura necessária para persistir e gerenciar sessões de autenticação.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

export const version = 2;
export const name = 'security_sessions';

export function up(db) {
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_sessions_user_expiry
      ON sessions(user_id, expires_at);
  `);
}
