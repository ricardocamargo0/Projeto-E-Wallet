import * as service from './auth.service.js';
import { env } from '../../config/env.js';

const sessionCookieOptions = (maxAge) => ({
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: 'strict',
  ...(maxAge ? { maxAge } : {}),
  path: '/'
});

function attachSession(res, token) {
  res.cookie('ewallet_session', token, sessionCookieOptions(7 * 24 * 60 * 60 * 1000));
}

export async function register(req, res, next) {
  try {
    const result = await service.register(req.validated.body);
    attachSession(res, result.token);
    return res.status(201).json({ user: result.user });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const result = await service.login(req.validated.body);
    attachSession(res, result.token);
    return res.json({ user: result.user });
  } catch (error) {
    return next(error);
  }
}

export function me(req, res, next) {
  try {
    return res.json({ user: service.currentUser(req.userId) });
  } catch (error) {
    return next(error);
  }
}

export function logout(req, res) {
  service.logout(req.cookies?.ewallet_session);
  res.clearCookie('ewallet_session', sessionCookieOptions());
  return res.status(204).end();
}
