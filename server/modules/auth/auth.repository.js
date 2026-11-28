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
