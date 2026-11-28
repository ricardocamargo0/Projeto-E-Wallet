import db from '../../database/db.js';

export function findByEmail(email) {
  return db.prepare('SELECT id, full_name, email, password_hash FROM users WHERE email = ? COLLATE NOCASE').get(email);
}

export function createUser({ fullName, email, passwordHash }) {
  return db.transaction(() => {
    const result = db.prepare('INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)')
      .run(fullName, email.toLowerCase(), passwordHash);
    const userId = Number(result.lastInsertRowid);
    db.prepare('INSERT INTO wallets (user_id) VALUES (?)').run(userId);
    return userId;
  })();
}

export function createSession({ id, userId, expiresAt }) {
  db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').run(id, userId, expiresAt);
}

export function findSessionUser(userId) {
  return db.prepare('SELECT id, full_name, email FROM users WHERE id = ?').get(userId);
}

export function deleteSession(sessionId) {
  db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
}

export function cleanupExpiredSessions(now = Date.now()) {
  return db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now).changes;
}

export function listSessions(userId) {
  return db.prepare(`
    SELECT id, created_at AS createdAt, expires_at AS expiresAt
    FROM sessions
    WHERE user_id = ? AND expires_at > ?
    ORDER BY created_at DESC, id DESC
  `).all(userId, Date.now());
}

export function deleteUserSession(sessionId, userId) {
  return db.prepare('DELETE FROM sessions WHERE id = ? AND user_id = ?').run(sessionId, userId).changes;
}

export function deleteOtherSessions(userId, currentSessionId) {
  return db.prepare('DELETE FROM sessions WHERE user_id = ? AND id <> ?').run(userId, currentSessionId).changes;
}

export function findPasswordHash(userId) {
  return db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId)?.password_hash;
}

export function updatePassword(userId, passwordHash) {
  return db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, userId).changes;
}
