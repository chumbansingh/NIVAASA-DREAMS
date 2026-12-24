import { setActivityActor } from '../db/queries/activityQueries.js';
import { AppError } from '../utils/http.js';
import { requireCurrentCredential, requireBusinessAccess } from '../utils/credentialPolicy.js';
import * as queries from '../db/queries/consultationQueries.js';

const transitions = {
  pending: ['reviewed', 'cancelled'],
  reviewed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

function todayInNepal() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const part = type => parts.find(item => item.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export async function submitConsultation(input, user, version) {
  if (!user) throw new AppError(401, 'Authentication required');
  if (!['client', 'admin'].includes(user.role)) throw new AppError(403, 'Insufficient permissions');
  if (input.preferred_date && input.preferred_date < todayInNepal()) {
    throw new AppError(400, 'Preferred date cannot be in the past');
  }
  return queries.withConsultationTransaction(async db => {
    const account = await queries.lockActiveUser(user.id, db);
    requireCurrentCredential(account, version);
    requireBusinessAccess(account);
    if (!['client', 'admin'].includes(account.role)) throw new AppError(403, 'Insufficient permissions');
    if (input.email !== account.email) {
      throw new AppError(400, 'Use your registered email for an authenticated consultation');
    }
    if (input.service_id && !await queries.lockActiveService(input.service_id, db)) {
      throw new AppError(400, 'Selected service is unavailable');
    }
    await setActivityActor(db, account);
    return queries.insertConsultation(account.id, input, db);
  });
}

async function getPage({ page, limit, status, service_id, search }, ownerId) {
  const { consultations, total } = await queries.listConsultations({
    ownerId, status, service_id, search, limit, offset: (page - 1) * limit,
  });
  return { consultations, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } };
}

export function getOwnConsultations(userId, filters) {
  return getPage(filters, userId);
}

export function getAdminConsultations(filters) {
  return getPage(filters, null);
}

export async function getConsultation(id, user) {
  const consultation = await queries.findConsultation(id, user.role === 'admin' ? null : user.id);
  if (!consultation) throw new AppError(404, 'Consultation not found');
  return consultation;
}

export async function changeConsultationStatus(id, status, actorId) {
  return queries.withConsultationTransaction(async db => {
    const actor = await queries.lockActiveUser(actorId, db);
    if (!actor) throw new AppError(401, 'Invalid or expired session');
    if (actor.role !== 'admin') throw new AppError(403, 'Insufficient permissions');
    const consultation = await queries.lockConsultation(id, db);
    if (!consultation) throw new AppError(404, 'Consultation not found');
    if (consultation.status === status) return queries.findConsultation(id, null, db);
    if (!transitions[consultation.status].includes(status)) {
      throw new AppError(409, 'Invalid consultation status transition');
    }
    if (['completed', 'cancelled'].includes(status) && await queries.hasActiveAppointments(id, db)) {
      throw new AppError(409, 'Resolve active appointments before closing this consultation');
    }
    await setActivityActor(db, actor);
    return queries.setConsultationStatus(id, status, db);
  });
}
