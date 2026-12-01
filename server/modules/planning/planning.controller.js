/* ANOTAÇÃO DO PROJETO
 * CONTROLLER DE PLANEJAMENTO: recebe as chamadas da API e encaminha cada operação ao serviço correspondente.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import * as service from './planning.service.js';
const run = (handler, status = 200) => async (req, res, next) => {
  try {
    const result = await handler(req);
    if (result === undefined) return res.status(status).json({ success: true });
    return res.status(status).json(result);
  } catch (error) { return next(error); }
};
export const getDashboard = run((req) => service.getDashboard(req.userId));
export const createRecurring = run((req) => service.createRecurring(req.userId, req.validated.body), 201);
export const setRecurringActive = run((req) => service.setRecurringActive(req.userId, req.params.id, req.validated.body));
export const deleteRecurring = async (req, res, next) => { try { await service.deleteRecurring(req.userId, req.params.id); return res.status(204).end(); } catch (error) { return next(error); } };
export const saveBudget = async (req, res, next) => { try { await service.saveBudget(req.userId, req.validated.body); return res.status(201).json({ success: true }); } catch (error) { return next(error); } };
export const deleteBudget = async (req, res, next) => { try { await service.deleteBudget(req.userId, req.params.id); return res.status(204).end(); } catch (error) { return next(error); } };
export const createGoal = run((req) => service.createGoal(req.userId, req.validated.body), 201);
export const contribute = run((req) => service.contribute(req.userId, req.params.id, req.validated.body), 201);
export const deleteGoal = async (req, res, next) => { try { await service.deleteGoal(req.userId, req.params.id); return res.status(204).end(); } catch (error) { return next(error); } };
