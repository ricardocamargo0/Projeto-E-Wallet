import jwt from 'jsonwebtoken';
import db from '../database/db.js';
import { env } from '../config/env.js';

export function requireAuth(req, res, next) {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
  const token = req.cookies?.ewallet_session;
  if (!token) return res.status(401).json({ message: 'Faça login para continuar.' });

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const userId = Number(payload.sub);
    const session = db.prepare(
      'SELECT id FROM sessions WHERE id = ? AND user_id = ? AND expires_at > ?'
    ).get(payload.jti, userId, Date.now());

    if (!session) {
      res.clearCookie('ewallet_session');
      return res.status(401).json({ message: 'Sua sessão expirou. Entre novamente.' });
    }

    req.userId = userId;
    req.sessionId = payload.jti;
    return next();
  } catch {
    res.clearCookie('ewallet_session');
    return res.status(401).json({ message: 'Sua sessão expirou. Entre novamente.' });
  }
}
