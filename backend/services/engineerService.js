import { setActivityActor } from '../db/queries/activityQueries.js';
import bcrypt from 'bcrypt';
import { AppError } from '../utils/http.js';
import { findUserProfile, withUserStatusTransaction } from '../db/queries/userQueries.js';
import * as queries from '../db/queries/engineerQueries.js';

async function requireActiveAdmin(id, db) {
  const actor = await findUserProfile(id, db);
  if (!actor?.is_active) throw new AppError(401, 'Invalid or expired session');
  if (actor.role !== 'admin') throw new AppError(403, 'Insufficient permissions');
  await setActivityActor(db, actor);
}

export async function createEngineer(actorId, input) {
  const hash = await bcrypt.hash(input.password, 12);
  try {
    return await withUserStatusTransaction(async db => {
      await requireActiveAdmin(actorId, db);
      return queries.insertEngineer(input, hash, db);
    });
  } catch (error) {
    if (error.code === '23505' && error.constraint === 'users_email_key') {
      throw new AppError(409, 'Email is already registered');
    }
    throw error;
  }
}

export async function getEngineers({ page, limit, search, status }) {
  const { engineers, total } = await queries.listEngineers({
    search, status, limit, offset: (page - 1) * limit,
  });
  return { engineers, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } };
}

export async function getEngineer(id, own = false) {
  const engineer = await queries.findEngineer(id);
  if (own && engineer && !engineer.is_active) throw new AppError(401, 'Invalid or expired session');
  if (!engineer) throw new AppError(404, 'Engineer profile not found');
  return engineer;
}

export async function editEngineer(actorId, id, input) {
  return withUserStatusTransaction(async db => {
    await requireActiveAdmin(actorId, db);
    const engineer = await queries.updateEngineer(id, input, db);
    if (!engineer) throw new AppError(404, 'Engineer profile not found');
    return engineer;
  });
}
