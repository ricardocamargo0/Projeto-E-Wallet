/* ANOTAÇÃO DO PROJETO
 * MIDDLEWARE CSRF: cria e valida o token de proteção utilizado nas requisições que modificam dados.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

function tokenForSession(sessionId) {
  return createHmac('sha256', env.jwtSecret).update(sessionId).digest('base64url');
}

export function createCsrfToken(sessionId) {
  return tokenForSession(sessionId);
}

export function requireCsrf(req, res, next) {
  const supplied = req.get('x-csrf-token') || '';
  const expected = tokenForSession(req.sessionId);
  const suppliedBuffer = Buffer.from(supplied);
  const expectedBuffer = Buffer.from(expected);

  if (suppliedBuffer.length !== expectedBuffer.length || !timingSafeEqual(suppliedBuffer, expectedBuffer)) {
    return res.status(403).json({
      message: 'A validação de segurança da requisição falhou. Atualize a página e tente novamente.',
      code: 'CSRF_VALIDATION_FAILED'
    });
  }

  return next();
}
