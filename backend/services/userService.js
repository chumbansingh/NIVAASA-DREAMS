import { setActivityActor } from '../db/queries/activityQueries.js';
import bcrypt from 'bcrypt';
import { requireCurrentCredential, requireBusinessAccess } from '../utils/credentialPolicy.js';
import { withConsultationTransaction } from '../db/queries/consultationQueries.js';
import { findCredential } from '../db/queries/credentialQueries.js';
import { AppError } from '../utils/http.js';
import {
  findUserProfile, findOwnUserProfile, changeUserEmail,
  updateUserProfile,
  listUsers,
  countActiveAdmins,
  hasActiveEngineerAppointments,
  setUserStatus,
  withUserStatusTransaction,
} from '../db/queries/userQueries.js';

export async function getOwnProfile(id) {
  const user = await findOwnUserProfile(id);
  if (!user?.is_active) throw new AppError(401, 'Invalid or expired session');
  return user;
}

function withOwnProfileTransaction(id, version, work) {
  return withConsultationTransaction(async db => {
    const actor = await findCredential(id, db, true);
    requireCurrentCredential(actor, version);
    requireBusinessAccess(actor);
    await setActivityActor(db, actor);
    return work(db);
  });
}

export async function editOwnProfile(id, input, version) {
  const user = await withOwnProfileTransaction(id, version, db => updateUserProfile(id, input, version, db));
  if (!user) throw new AppError(401, 'Invalid or expired session');
  return user;
}

export async function getUsers({ page, limit, search, role, status }) {
  const { users, total } = await listUsers({
    search, role, status, limit, offset: (page - 1) * limit,
  });
  return {
    users,
    pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
  };
}

export async function getUser(id) {
  const user = await findUserProfile(id);
  if (!user) throw new AppError(404, 'User not found');
  return user;
}

export async function changeUserStatus(actorId, targetId, isActive) {
  return withUserStatusTransaction(async db => {
    // Recheck permissions after acquiring the lock, not just at route entry.
    const actor = await findUserProfile(actorId, db);
    if (!actor?.is_active) throw new AppError(401, 'Invalid or expired session');
    if (actor.role !== 'admin') throw new AppError(403, 'Insufficient permissions');

    const target = await findUserProfile(targetId, db);
    if (!target) throw new AppError(404, 'User not found');
    if (target.is_active === isActive) return target;

    if (!isActive && target.role === 'admin' && await countActiveAdmins(db) <= 1) {
      throw new AppError(409, 'Cannot deactivate the last active administrator');
    }
    if (!isActive && target.role === 'engineer' && await hasActiveEngineerAppointments(targetId, db)) {
      throw new AppError(409, 'Reassign or resolve active appointments before deactivating this engineer');
    }
    await setActivityActor(db, actor);
    return setUserStatus(targetId, isActive, db);
  });
}

export async function editOwnEmail(id, version, { email, current_password }) {
  const record = await findCredential(id);
  requireCurrentCredential(record, version);
  requireBusinessAccess(record);
  if (!await bcrypt.compare(current_password, record.password_hash)) throw new AppError(400, 'Current password is incorrect');
  try {
    await withOwnProfileTransaction(id, version, async db => {
      if (!await changeUserEmail(id, version, email, db)) throw new AppError(409, 'Choose a different email or sign in again.');
    });
  } catch (error) {
    if (error.code === '23505') throw new AppError(409, 'Email is already registered');
    throw error;
  }
}
