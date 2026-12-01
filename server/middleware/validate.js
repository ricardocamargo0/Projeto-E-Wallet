/* ANOTAÇÃO DO PROJETO
 * VALIDAÇÃO DE ENTRADA: executa schemas de validação e disponibiliza os dados conferidos para as próximas camadas.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { AppError } from '../shared/errors/AppError.js';

export function validate(schema, source = 'body', message = 'Confira os dados informados.') {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      return next(new AppError(400, message, 'VALIDATION_ERROR', parsed.error.flatten().fieldErrors));
    }
    req.validated = { ...(req.validated || {}), [source]: parsed.data };
    return next();
  };
}
