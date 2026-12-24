import { withActivityTransaction, recordLogin, setActivityActor } from '../db/queries/activityQueries.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/http.js';
import { requireCurrentCredential, safeSessionUser } from '../utils/credentialPolicy.js';
import { insertClient, findUserForLogin, findUserById } from '../db/queries/userQueries.js';

import { withConsultationTransaction } from '../db/queries/consultationQueries.js';
import { revokeCredentialVersion } from '../db/queries/credentialQueries.js';

const secret = Buffer.from(env.JWT_SECRET, 'hex');
const issuer = 'nivaasa-api';
const audience = 'nivaasa-web';
const dummyHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);

function issueToken(user, version = 0) {
  return jwt.sign({ cv: version }, secret, {
    algorithm: 'HS256', issuer, audience,
    subject: String(user.id), expiresIn: env.jwtSeconds,
  });
}

export async function registerClient(input) {
  const password_hash = await bcrypt.hash(input.password, 12);
  let user;
  try {
    user = await withActivityTransaction(null, db => insertClient({ ...input, password_hash }, db));
  } catch (error) {
    if (error.code === '23505') throw new AppError(409, 'Email is already registered');
    throw error;
  }
  return { user: safeSessionUser(user), token: issueToken(user) };
}

export async function loginClient({ email, password }) {
  const record = await findUserForLogin(email);
  const matches = await bcrypt.compare(password, record?.password_hash ?? dummyHash);
  if (!record || !matches || !record.is_active || !record.credential_valid) {
    throw new AppError(401, 'Invalid email or password');
  }
  const user = safeSessionUser(record);
  await recordLogin(user);
  return { user, token: issueToken(user, record.credential_version) };
}

export async function authenticateSession(token) {
  let payload;
  try {
    payload = jwt.verify(token, secret, { algorithms: ['HS256'], issuer, audience });
  } catch {
    throw new AppError(401, 'Invalid or expired session');
  }
  if (typeof payload !== 'object' || !payload || !Number.isInteger(payload.exp) || !Number.isInteger(payload.cv) || payload.cv < 0 ||
      typeof payload.sub !== 'string' || !/^[1-9]\d{0,9}$/.test(payload.sub) || Number(payload.sub) > 2147483647) {
    throw new AppError(401, 'Invalid session');
  }
  const record = await findUserById(Number(payload.sub));
  requireCurrentCredential(record, payload.cv);
  return { user: safeSessionUser(record), version: record.credential_version };
}

// Logout intentionally revokes every session of the current credential version.
// An absent, malformed, expired or already-revoked token is safe to clear.
export async function logoutAllSessions(token) {
  if (!token) return;
  let session;
  try { session = await authenticateSession(token); }
  catch (error) { if (error instanceof AppError && error.status === 401) return; throw error; }
  await withConsultationTransaction(async db => {
    await setActivityActor(db, session.user);
    await revokeCredentialVersion(session.user.id, session.version, db);
  });
}
