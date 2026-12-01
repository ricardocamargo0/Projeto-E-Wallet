/* ANOTAÇÃO DO PROJETO
 * CONTROLLER DE AUTENTICAÇÃO: conecta as requisições HTTP aos serviços de autenticação e monta as respostas e cookies.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import * as service from './auth.service.js';
import { createCsrfToken } from '../../middleware/csrf.js';
import { env } from '../../config/env.js';

const sessionCookieOptions = (maxAge) => ({
  httpOnly: true, secure: env.nodeEnv === 'production', sameSite: 'strict',
  ...(maxAge ? { maxAge } : {}), path: '/'
});
function attachSession(res, token) {
  res.cookie('ewallet_session', token, sessionCookieOptions(7 * 24 * 60 * 60 * 1000));
}
export async function register(req, res, next) {
  try { const result = await service.register(req.validated.body); attachSession(res, result.token); return res.status(201).json({ user: result.user }); }
  catch (error) { return next(error); }
}
export async function login(req, res, next) {
  try { const result = await service.login(req.validated.body); attachSession(res, result.token); return res.json({ user: result.user }); }
  catch (error) { return next(error); }
}
export async function me(req, res, next) {
  try { return res.json({ user: await service.currentUser(req.userId) }); }
  catch (error) { return next(error); }
}
export function csrf(req, res) { return res.json({ csrfToken: createCsrfToken(req.sessionId) }); }
export async function sessions(req, res, next) {
  try { return res.json({ sessions: await service.getSessions(req.userId, req.sessionId) }); }
  catch (error) { return next(error); }
}
export async function revokeSession(req, res, next) {
  try { return res.json(await service.revokeSession(req.userId, req.sessionId, req.params.id)); }
  catch (error) { return next(error); }
}
export async function revokeOtherSessions(req, res, next) {
  try { return res.json(await service.revokeOtherSessions(req.userId, req.sessionId)); }
  catch (error) { return next(error); }
}
export async function changePassword(req, res, next) {
  try { return res.json(await service.changePassword(req.userId, req.sessionId, req.validated.body)); }
  catch (error) { return next(error); }
}
export async function logout(req, res, next) {
  try { await service.logout(req.cookies?.ewallet_session); res.clearCookie('ewallet_session', sessionCookieOptions()); return res.status(204).end(); }
  catch (error) { return next(error); }
}
