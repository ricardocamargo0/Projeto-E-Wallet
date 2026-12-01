/* ANOTAÇÃO DO PROJETO
 * VALIDAÇÃO DE ORIGEM: permite operações de escrita somente quando a origem corresponde ao frontend configurado.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { env } from '../config/env.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function validateRequestOrigin(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');
  let requestOrigin = null;

  try {
    if (originHeader) requestOrigin = new URL(originHeader).origin;
    else if (refererHeader) requestOrigin = new URL(refererHeader).origin;
  } catch {
    requestOrigin = null;
  }

  if (!requestOrigin || requestOrigin !== env.clientOrigin || req.get('sec-fetch-site') === 'cross-site') {
    return res.status(403).json({
      message: 'Origem da requisição não autorizada.',
      code: 'ORIGIN_NOT_ALLOWED'
    });
  }

  return next();
}
