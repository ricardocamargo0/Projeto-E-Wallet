import * as service from './transactions.service.js';

export function list(req, res, next) {
  try {
    return res.json(service.list(req.userId, req.validated.query));
  } catch (error) {
    return next(error);
  }
}

export function create(req, res, next) {
  try {
    const result = service.create(req.userId, req.validated.body);
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
}
