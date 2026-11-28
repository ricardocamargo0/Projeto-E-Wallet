import * as service from './planning.service.js';

const run = (handler) => (req, res, next) => {
  try {
    const result = handler(req);
    if (result === undefined) return res.json({ success: true });
    return res.json(result);
  } catch (error) {
    return next(error);
  }
};

export const getDashboard = run((req) => service.getDashboard(req.userId));
export const createRecurring = (req, res, next) => {
  try { return res.status(201).json(service.createRecurring(req.userId, req.validated.body)); }
  catch (error) { return next(error); }
};
export const setRecurringActive = run((req) => service.setRecurringActive(req.userId, req.params.id, req.validated.body));
export const deleteRecurring = (req, res, next) => {
  try { service.deleteRecurring(req.userId, req.params.id); return res.status(204).end(); }
  catch (error) { return next(error); }
};
export const saveBudget = (req, res, next) => {
  try { service.saveBudget(req.userId, req.validated.body); return res.status(201).json({ success: true }); }
  catch (error) { return next(error); }
};
export const deleteBudget = (req, res, next) => {
  try { service.deleteBudget(req.userId, req.params.id); return res.status(204).end(); }
  catch (error) { return next(error); }
};
export const createGoal = (req, res, next) => {
  try { return res.status(201).json(service.createGoal(req.userId, req.validated.body)); }
  catch (error) { return next(error); }
};
export const contribute = (req, res, next) => {
  try { return res.status(201).json(service.contribute(req.userId, req.params.id, req.validated.body)); }
  catch (error) { return next(error); }
};
export const deleteGoal = (req, res, next) => {
  try { service.deleteGoal(req.userId, req.params.id); return res.status(204).end(); }
  catch (error) { return next(error); }
};
