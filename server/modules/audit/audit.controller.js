import * as service from './audit.service.js';
export async function list(req, res, next) {
  try { return res.json(await service.listAuditLogs(req.userId, req.validated.query)); }
  catch (error) { return next(error); }
}
export async function integrity(req, res, next) {
  try { return res.json(await service.getFinancialIntegrity(req.userId)); }
  catch (error) { return next(error); }
}
