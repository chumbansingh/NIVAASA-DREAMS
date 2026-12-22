import { env } from '../config/env.js';
import { authenticateSession } from '../services/authService.js';
import { AppError } from '../utils/http.js';
import { requireBusinessAccess } from '../utils/credentialPolicy.js';

export const sessionCookieName = env.production ? '__Host-nivaasa_session' : 'nivaasa_session';
export const sessionCookieOptions = Object.freeze({
  httpOnly: true, secure: env.production, sameSite: 'lax', path: '/',
});

function readSessionCookie(req) {
  const prefix = `${sessionCookieName}=`;
  const matches = (req.headers.cookie ?? '').split(';').map(value => value.trim()).filter(value => value.startsWith(prefix));
  if (matches.length !== 1) return null;
  const token = matches[0].slice(prefix.length);
  return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token) ? token : null;
}

export async function protectForPasswordChange(req, res, next) {
  const token = readSessionCookie(req);
  if (!token) throw new AppError(401, 'Authentication required');
  const { user, version } = await authenticateSession(token);
  req.user = user;
  req.credentialVersion = version;
  next();
}

export async function protect(req, res, next) {
  return protectForPasswordChange(req, res, () => {
    requireBusinessAccess(req.user);
    next();
  });
}

export async function optionalProtect(req, res, next) {
  const hasSession = (req.headers.cookie ?? '').split(';')
    .some(value => value.trim().split('=', 1)[0].trim() === sessionCookieName);
  if (!hasSession) return next();
  // Never silently downgrade an expired or malformed session to a guest request.
  return protect(req, res, next);
}
