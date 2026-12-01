/* ANOTAÇÃO DO PROJETO
 * CONSULTAS DE AUTENTICAÇÃO: executa operações de persistência de usuários e sessões no banco de dados.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { query, withTransaction } from '../../database/db.js';

export async function findByEmail(email) {
  return (await query('SELECT id, full_name, email, password_hash FROM users WHERE lower(email) = lower(?)', [email])).rows[0];
}

export async function createUser({ fullName, email, passwordHash }) {
  return withTransaction(async () => {
    const result = await query('INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?) RETURNING id', [fullName, email.toLowerCase(), passwordHash]);
    const userId = Number(result.rows[0].id);
    await query('INSERT INTO wallets (user_id) VALUES (?)', [userId]);
    return userId;
  });
}

export async function createSession({ id, userId, expiresAt }) {
  await query('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)', [id, userId, expiresAt]);
}

export async function findSessionUser(userId) {
  return (await query('SELECT id, full_name, email FROM users WHERE id = ?', [userId])).rows[0];
}

export async function deleteSession(sessionId) {
  await query('DELETE FROM sessions WHERE id = ?', [sessionId]);
}

export async function cleanupExpiredSessions(now = Date.now()) {
  return (await query('DELETE FROM sessions WHERE expires_at <= ?', [now])).rowCount;
}

export async function listSessions(userId) {
  return (await query(`
    SELECT id, created_at AS "createdAt", expires_at AS "expiresAt"
    FROM sessions WHERE user_id = ? AND expires_at > ?
    ORDER BY created_at DESC, id DESC
  `, [userId, Date.now()])).rows;
}

export async function deleteUserSession(sessionId, userId) {
  return (await query('DELETE FROM sessions WHERE id = ? AND user_id = ?', [sessionId, userId])).rowCount;
}

export async function deleteOtherSessions(userId, currentSessionId) {
  return (await query('DELETE FROM sessions WHERE user_id = ? AND id <> ?', [userId, currentSessionId])).rowCount;
}

export async function findPasswordHash(userId) {
  return (await query('SELECT password_hash FROM users WHERE id = ?', [userId])).rows[0]?.password_hash;
}

export async function updatePassword(userId, passwordHash) {
  return (await query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, userId])).rowCount;
}
