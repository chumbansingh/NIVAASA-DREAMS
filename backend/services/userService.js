import { setActivityActor, withActivityTransaction } from '../db/queries/activityQueries.js';
import { AppError } from '../utils/http.js';
import {
  findUserProfile,
  updateUserProfile,
  listUsers,
  countActiveAdmins,
  hasActiveEngineerAppointments,
  setUserStatus,
  withUserStatusTransaction,
} from '../db/queries/userQueries.js';

export async function getOwnProfile(id) {
  const user = await findUserProfile(id);
  if (!user?.is_active) throw new AppError(401, 'Invalid or expired session');
  return user;
}

export async function editOwnProfile(id, input) {
  const user = await withActivityTransaction(id, db => updateUserProfile(id, input, db));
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