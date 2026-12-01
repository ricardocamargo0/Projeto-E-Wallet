/* ANOTAÇÃO DO PROJETO
 * ERRO DA APLICAÇÃO: classe compartilhada para representar erros esperados com status HTTP, código e detalhes.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

export class AppError extends Error {
  constructor(status, message, code = 'APPLICATION_ERROR', details = undefined) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
