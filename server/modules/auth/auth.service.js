/* ANOTAÇÃO DO PROJETO
 * REGRAS DE AUTENTICAÇÃO: concentra validações de cadastro, verificação de senha, criação e revogação de sessões.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppError } from '../../shared/errors/AppError.js';
import * as repository from './auth.repository.js';
import { env } from '../../config/env.js';

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
async function issueSession(userId) {
  await repository.cleanupExpiredSessions();
  const sessionId = randomUUID();
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  await repository.createSession({ id: sessionId, userId, expiresAt });
  return jwt.sign({ jti: sessionId }, env.jwtSecret, { subject: String(userId), expiresIn: '7d' });
}
function presentUser(user) {
  return { id: Number(user.id), fullName: user.full_name, email: user.email };
}

export async function register({ fullName, email, password }) {
  const passwordHash = await bcrypt.hash(password, 12);
  let userId;
  try { userId = await repository.createUser({ fullName, email, passwordHash }); }
  catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE' || error.code === '23505') throw new AppError(409, 'Este e-mail já possui cadastro.', 'EMAIL_ALREADY_REGISTERED');
    throw error;
  }
  const token = await issueSession(userId);
  return { user: presentUser({ id: userId, full_name: fullName, email: email.toLowerCase() }), token };
}
export async function login({ email, password }) {
  const user = await repository.findByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) throw new AppError(401, 'E-mail ou senha incorretos.', 'INVALID_CREDENTIALS');
  return { user: presentUser(user), token: await issueSession(user.id) };
}
export async function currentUser(userId) {
  const user = await repository.findSessionUser(userId);
  if (!user) throw new AppError(401, 'Usuário não encontrado.', 'USER_NOT_FOUND');
  return presentUser(user);
}
export async function getSessions(userId, currentSessionId) {
  return (await repository.listSessions(userId)).map((session) => ({ ...session, current: session.id === currentSessionId }));
}
export async function revokeSession(userId, currentSessionId, sessionId) {
  if (sessionId === currentSessionId) throw new AppError(400, 'Para encerrar este dispositivo, utilize a opção Sair da conta.', 'CURRENT_SESSION_PROTECTED');
  if (!(await repository.deleteUserSession(sessionId, userId))) throw new AppError(404, 'Sessão não encontrada.', 'SESSION_NOT_FOUND');
  return { revoked: true };
}
export async function revokeOtherSessions(userId, currentSessionId) {
  return { revokedCount: await repository.deleteOtherSessions(userId, currentSessionId) };
}
export async function changePassword(userId, currentSessionId, { currentPassword, newPassword }) {
  const passwordHash = await repository.findPasswordHash(userId);
  if (!passwordHash || !(await bcrypt.compare(currentPassword, passwordHash))) throw new AppError(400, 'A senha atual está incorreta.', 'CURRENT_PASSWORD_INVALID');
  if (currentPassword === newPassword) throw new AppError(400, 'A nova senha deve ser diferente da atual.', 'PASSWORD_UNCHANGED');
  const newPasswordHash = await bcrypt.hash(newPassword, 12);
  await repository.updatePassword(userId, newPasswordHash);
  const revokedCount = await repository.deleteOtherSessions(userId, currentSessionId);
  return { changed: true, revokedSessions: revokedCount };
}
export async function logout(token) {
  if (!token) return;
  try { const payload = jwt.verify(token, env.jwtSecret); if (payload.jti) await repository.deleteSession(payload.jti); }
  catch { /* Cookie inválido ou expirado: o controller ainda o remove. */ }
}
