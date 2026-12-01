/* ANOTAÇÃO DO PROJETO
 * CONTROLLER DE MOVIMENTAÇÕES: recebe parâmetros e dados validados, chama os serviços e prepara as respostas HTTP.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import * as service from './transactions.service.js';
export async function list(req, res, next) {
  try { return res.json(await service.list(req.userId, req.validated.query)); }
  catch (error) { return next(error); }
}
export async function create(req, res, next) {
  try { return res.status(201).json(await service.create(req.userId, req.validated.body)); }
  catch (error) { return next(error); }
}
