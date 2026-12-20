import { env } from '../config/env.js';
import { sessionCookieName, sessionCookieOptions } from '../middleware/authMiddleware.js';
import { registerClient, loginClient } from '../services/authService.js';
import { success } from '../utils/http.js';

function setSession(res, token) {
  res.cookie(sessionCookieName, token, { ...sessionCookieOptions, maxAge: env.jwtSeconds * 1000 });
}

export async function register(req, res) {
  const { user, token } = await registerClient(req.validated.body);
  setSession(res, token);
  return success(res, { user }, 'Account created', 201);
}

export async function login(req, res) {
  const { user, token } = await loginClient(req.validated.body);
  setSession(res, token);
  return success(res, { user }, 'Logged in');
}

export function logout(req, res) {
  res.clearCookie(sessionCookieName, sessionCookieOptions);
  return success(res, null, 'Logged out');
}

export function getMe(req, res) {
  return success(res, { user: req.user }, 'Current user retrieved');
}