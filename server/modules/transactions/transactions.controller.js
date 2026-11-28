import * as service from './transactions.service.js';
export async function list(req, res, next) {
  try { return res.json(await service.list(req.userId, req.validated.query)); }
  catch (error) { return next(error); }
}
export async function create(req, res, next) {
  try { return res.status(201).json(await service.create(req.userId, req.validated.body)); }
  catch (error) { return next(error); }
}
