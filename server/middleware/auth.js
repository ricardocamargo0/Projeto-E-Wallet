/* ANOTAÇÃO DO PROJETO
 * MIDDLEWARE DE AUTENTICAÇÃO: valida o cookie JWT e confirma no banco se a sessão vinculada continua ativa.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import jwt from 'jsonwebtoken';
import { query } from '../database/db.js';
import { env } from '../config/env.js';

export async function requireAuth(req, res, next) {
  const token = req.cookies?.ewallet_session;
  if (!token) return res.status(401).json({ message: 'Faça login para continuar.' });
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    res.clearCookie('ewallet_session');
    return res.status(401).json({ message: 'Sua sessão expirou. Entre novamente.' });
  }
  const userId = Number(payload.sub);
  await query('DELETE FROM sessions WHERE expires_at <= ?', [Date.now()]);
  const session = (await query('SELECT id FROM sessions WHERE id = ? AND user_id = ? AND expires_at > ?', [payload.jti, userId, Date.now()])).rows[0];
  if (!session) {
    res.clearCookie('ewallet_session');
    return res.status(401).json({ message: 'Sua sessão expirou. Entre novamente.' });
  }
  req.userId = userId;
  req.sessionId = payload.jti;
  return next();
}
