import { AppError } from '../utils/http.js';
import * as queries from '../db/queries/appointmentQueries.js';
import { withConsultationTransaction, lockActiveUser, lockConsultation,
  hasActiveAppointments } from '../db/queries/consultationQueries.js';

const activeStatuses = ['scheduled', 'confirmed'];
const transitions = {
  scheduled: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

function serialize(appointment, admin) {
  const result = { ...appointment };
  for (const field of ['starts_at', 'ends_at', 'created_at', 'updated_at']) {
    result[field] = new Date(result[field]).toISOString();
  }
  if (!admin) delete result.notes;
  return result;
}

async function calendarTransaction(actorId, work) {
  try {
    return await withConsultationTransaction(async db => {
      const actor = await lockActiveUser(actorId, db);
      if (!actor) throw new AppError(401, 'Invalid or expired session');
      if (actor.role !== 'admin') throw new AppError(403, 'Insufficient permissions');
      return work(db);
    });
  } catch (error) {
    if (error.code === '23P01' && error.constraint === 'appointments_no_overlap') {
      throw new AppError(409, 'Appointment overlaps an existing booking');
    }
    if (error.code === '40P01' || error.code === '40001') {
      throw new AppError(409, 'Concurrent calendar change; please retry');
    }
    throw error;
  }
}

function validateFutureSlot(startsAt, endsAt) {
  if (Date.parse(endsAt) <= Date.parse(startsAt)) {
    throw new AppError(400, 'End time must be after start time');
  }
  if (Date.parse(startsAt) <= Date.now()) {
    throw new AppError(400, 'Appointment start time must be in the future');
  }
}

async function getPage(filters, ownerId, admin) {
  const { page, limit } = filters;
  const { appointments, total } = await queries.listAppointments({
    ...filters, ownerId, admin, offset: (page - 1) * limit,
  });
  return { appointments: appointments.map(item => serialize(item, admin)),
    pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } };
}

export function getOwnAppointments(userId, filters) {
  return getPage(filters, userId, false);
}

export function getAdminAppointments(filters) {
  return getPage(filters, null, true);
}

export async function getAppointment(id, user) {
  const admin = user.role === 'admin';
  const appointment = await queries.findAppointment(id, admin ? null : user.id, admin);
  if (!appointment) throw new AppError(404, 'Appointment not found');
  return serialize(appointment, admin);
}

export function scheduleAppointment(input, actorId) {
  return calendarTransaction(actorId, async db => {
    const consultation = await lockConsultation(input.consultation_id, db);
    if (!consultation) throw new AppError(404, 'Consultation not found');
    if (consultation.status !== 'reviewed') {
      throw new AppError(409, 'Review the consultation before scheduling an appointment');
    }
    if (await hasActiveAppointments(consultation.id, db)) {
      throw new AppError(409, 'This consultation already has an active appointment');
    }
    validateFutureSlot(input.starts_at, input.ends_at);
    return serialize(await queries.insertAppointment(input, db), true);
  });
}

export function editAppointment(id, input, actorId) {
  return calendarTransaction(actorId, async db => {
    // Keep the same parent-first lock order as consultation status changes.
    const consultationId = await queries.findAppointmentConsultationId(id, db);
    if (!consultationId) throw new AppError(404, 'Appointment not found');
    const consultation = await lockConsultation(consultationId, db);
    const current = await queries.lockAppointment(id, db);
    if (!consultation || !current) throw new AppError(404, 'Appointment not found');

    const startsAt = new Date(input.starts_at ?? current.starts_at).toISOString();
    const endsAt = new Date(input.ends_at ?? current.ends_at).toISOString();
    const rescheduled = startsAt !== current.starts_at.toISOString()
      || endsAt !== current.ends_at.toISOString();
    const notes = input.notes === undefined ? current.notes : input.notes;
    let status = input.status ?? current.status;
    if (rescheduled && current.status === 'confirmed') status = 'scheduled';

    if (!rescheduled && status === current.status && notes === current.notes) {
      return serialize(await queries.findAppointment(id, null, true, db), true);
    }
    if (!activeStatuses.includes(current.status)) {
      throw new AppError(409, 'Completed or cancelled appointments cannot be edited');
    }
    if (consultation.status !== 'reviewed') {
      throw new AppError(409, 'Appointment belongs to a consultation that is not open for scheduling');
    }
    if (rescheduled) validateFutureSlot(startsAt, endsAt);
    if (!rescheduled && status !== current.status && !transitions[current.status].includes(status)) {
      throw new AppError(409, 'Invalid appointment status transition');
    }
    if (status === 'confirmed' && current.status !== 'confirmed' && Date.parse(endsAt) <= Date.now()) {
      throw new AppError(409, 'Cannot confirm an appointment that has already ended');
    }
    if (status === 'completed' && Date.parse(endsAt) > Date.now()) {
      throw new AppError(409, 'Cannot complete an appointment before its end time');
    }
    return serialize(await queries.updateAppointment(id, {
      starts_at: startsAt, ends_at: endsAt, status, notes,
    }, db), true);
  });
}