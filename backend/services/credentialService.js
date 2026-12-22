import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { AppError } from '../utils/http.js';
import { requireCurrentCredential } from '../utils/credentialPolicy.js';
import { findCredential, replacePassword, issueTemporaryPassword } from '../db/queries/credentialQueries.js';
import { withConsultationTransaction } from '../db/queries/consultationQueries.js';
import { withUserStatusTransaction } from '../db/queries/userQueries.js';
import { setActivityActor } from '../db/queries/activityQueries.js';

export async function changePassword(actorId, version, { current_password, new_password }) {
  const record = await findCredential(actorId);
  requireCurrentCredential(record, version);
  if (!await bcrypt.compare(current_password, record.password_hash)) {
    throw new AppError(400, 'Current password is incorrect');
  }
  const hash = await bcrypt.hash(new_password, 12);
  await withConsultationTransaction(async db => {
    await setActivityActor(db, record);
    if (!await replacePassword(actorId, version, hash, db)) {
      throw new AppError(409, 'Credentials changed. Sign in again.');
    }
  });
}

// Only active clients and engineers can be reset here; administrator recovery is an offline operational procedure.
export async function resetAccountPassword(actorId, version, targetId, { admin_password }) {
  const actor = await findCredential(actorId);
  requireCurrentCredential(actor, version);
  if (actor.role !== 'admin' || actor.password_change_required) throw new AppError(403, 'Insufficient permissions');
  if (!await bcrypt.compare(admin_password, actor.password_hash)) throw new AppError(400, 'Administrator password is incorrect');
  const temporary_password = randomBytes(32).toString('base64url');
  const hash = await bcrypt.hash(temporary_password, 12);
  const result = await withUserStatusTransaction(async db => {
    const currentActor = await findCredential(actorId, db);
    requireCurrentCredential(currentActor, version);
    if (currentActor.role !== 'admin' || currentActor.password_change_required) throw new AppError(403, 'Insufficient permissions');
    const target = await findCredential(targetId, db);
    if (!target) throw new AppError(404, 'User not found');
    if (target.role === 'admin') throw new AppError(403, 'Administrator recovery is not available here');
    if (!target.is_active) throw new AppError(409, 'Activate the account before resetting its password');
    await setActivityActor(db, currentActor);
    const updated = await issueTemporaryPassword(targetId, hash, db);
    if (!updated) throw new AppError(409, 'Account changed. Refresh and try again.');
    return updated;
  });
  return { temporary_password, expires_at: result.expires_at };
}
