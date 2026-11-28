import * as service from './audit.service.js';

export function list(req, res, next) {
  try { return res.json(service.listAuditLogs(req.userId, req.validated.query)); }
  catch (error) { return next(error); }
}

export function integrity(req, res, next) {
  try { return res.json(service.getFinancialIntegrity(req.userId)); }
  catch (error) { return next(error); }
}
