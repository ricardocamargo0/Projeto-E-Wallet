/* ANOTAÇÃO DO PROJETO
 * TRATAMENTO DE ERROS: converte falhas conhecidas em respostas HTTP padronizadas e evita expor detalhes internos ao usuário.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { AppError } from '../shared/errors/AppError.js';

export function errorHandler(error, _req, res, _next) {
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'O corpo da requisição contém JSON inválido.', code: 'INVALID_JSON' });
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ message: 'O corpo da requisição excede o tamanho permitido.', code: 'PAYLOAD_TOO_LARGE' });
  }
  if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ message: 'Este registro já existe.', code: 'CONFLICT' });
  }
  if (error instanceof AppError) {
    return res.status(error.status).json({
      message: error.message,
      code: error.code,
      ...(error.details ? { errors: error.details } : {})
    });
  }
  console.error('[api:error]', error);
  return res.status(500).json({
    message: 'Ocorreu um erro interno. Tente novamente.',
    code: 'INTERNAL_SERVER_ERROR'
  });
}
