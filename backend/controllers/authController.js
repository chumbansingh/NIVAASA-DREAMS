import { changePassword, resetAccountPassword } from '../services/credentialService.js';
import { env } from '../config/env.js';
import { sessionCookieName, sessionCookieOptions, readSessionCookie } from '../middleware/authMiddleware.js';
import { registerClient, loginClient, logoutAllSessions } from '../services/authService.js';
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

export async function logout(req, res) {
  await logoutAllSessions(readSessionCookie(req));
  res.clearCookie(sessionCookieName, sessionCookieOptions);
  return success(res, null, 'Signed out on all devices');
}

export function getMe(req, res) {
  return success(res, { user: req.user }, 'Current user retrieved');
}

export async function updatePassword(req, res) {
  await changePassword(req.user.id, req.credentialVersion, req.validated.body);
  res.clearCookie(sessionCookieName, sessionCookieOptions);
  return success(res, null, 'Password changed. Sign in again.');
}

export async function resetPassword(req, res) {
  const data = await resetAccountPassword(req.user.id, req.credentialVersion, req.validated.params.id, req.validated.body);
  return success(res, data, 'Temporary password issued');
}
