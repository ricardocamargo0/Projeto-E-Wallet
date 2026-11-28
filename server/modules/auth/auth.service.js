import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppError } from '../../shared/errors/AppError.js';
import * as repository from './auth.repository.js';
import { env } from '../../config/env.js';

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function issueSession(userId) {
  repository.cleanupExpiredSessions();
  const sessionId = randomUUID();
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  repository.createSession({ id: sessionId, userId, expiresAt });
  const token = jwt.sign({ jti: sessionId }, env.jwtSecret, {
    subject: String(userId),
    expiresIn: '7d'
  });
  return token;
}

function presentUser(user) {
  return { id: user.id, fullName: user.full_name, email: user.email };
}

export async function register({ fullName, email, password }) {
  const passwordHash = await bcrypt.hash(password, 12);
  let userId;
  try {
    userId = repository.createUser({ fullName, email, passwordHash });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw new AppError(409, 'Este e-mail já possui cadastro.', 'EMAIL_ALREADY_REGISTERED');
    }
    throw error;
  }
  const user = { id: userId, full_name: fullName, email: email.toLowerCase() };
  return { user: presentUser(user), token: issueSession(userId) };
}

export async function login({ email, password }) {
  const user = repository.findByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new AppError(401, 'E-mail ou senha incorretos.', 'INVALID_CREDENTIALS');
  }
  return { user: presentUser(user), token: issueSession(user.id) };
}

export function currentUser(userId) {
  const user = repository.findSessionUser(userId);
  if (!user) throw new AppError(401, 'Usuário não encontrado.', 'USER_NOT_FOUND');
  return presentUser(user);
}

export function getSessions(userId, currentSessionId) {
  return repository.listSessions(userId).map((session) => ({
    ...session,
    current: session.id === currentSessionId
  }));
}

export function revokeSession(userId, currentSessionId, sessionId) {
  if (sessionId === currentSessionId) {
    throw new AppError(400, 'Para encerrar este dispositivo, utilize a opção Sair da conta.', 'CURRENT_SESSION_PROTECTED');
  }
  if (!repository.deleteUserSession(sessionId, userId)) {
    throw new AppError(404, 'Sessão não encontrada.', 'SESSION_NOT_FOUND');
  }
  return { revoked: true };
}

export function revokeOtherSessions(userId, currentSessionId) {
  return { revokedCount: repository.deleteOtherSessions(userId, currentSessionId) };
}

export async function changePassword(userId, currentSessionId, { currentPassword, newPassword }) {
  const passwordHash = repository.findPasswordHash(userId);
  if (!passwordHash || !(await bcrypt.compare(currentPassword, passwordHash))) {
    throw new AppError(400, 'A senha atual está incorreta.', 'CURRENT_PASSWORD_INVALID');
  }
  if (currentPassword === newPassword) {
    throw new AppError(400, 'A nova senha deve ser diferente da atual.', 'PASSWORD_UNCHANGED');
  }

  const newPasswordHash = await bcrypt.hash(newPassword, 12);
  repository.updatePassword(userId, newPasswordHash);
  const revokedCount = repository.deleteOtherSessions(userId, currentSessionId);
  return { changed: true, revokedSessions: revokedCount };
}

export function logout(token) {
  if (!token) return;
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (payload.jti) repository.deleteSession(payload.jti);
  } catch {
    // Sessão inválida ou expirada: o cookie ainda será removido pelo controller.
  }
}
