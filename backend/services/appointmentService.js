import { setActivityActor } from '../db/queries/activityQueries.js';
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
  for (const field of ['client_email','client_phone','project_location','project_message']) {
    if (result[field] == null) delete result[field];
  }
  return result;
}

async function calendarTransaction(actorId, work, role = 'admin') {
  try {
    return await withConsultationTransaction(async db => {
      const actor = await lockActiveUser(actorId, db);
      if (!actor) throw new AppError(401, 'Invalid or expired session');
      if (actor.role !== role) throw new AppError(403, 'Insufficient permissions');
      await setActivityActor(db, actor);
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

async function getPage(filters, ownerId, admin, engineerId = null) {
  const { page, limit } = filters;
  const { appointments, total } = await queries.listAppointments({
    ...filters, ownerId, admin, engineerId, offset: (page - 1) * limit,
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
    if (input.engineer_id) await requireEngineer(input.engineer_id, db);
    const consultation = await lockConsultation(input.consultation_id, db);
    if (!consultation) throw new AppError(404, 'Consultation not found');
    if (consultation.status !== 'reviewed') {
      throw new AppError(409, 'Review the consultation before scheduling an appointment');
    }
    if (await hasActiveAppointments(consultation.id, db)) {
      throw new AppError(409, 'This consultation already has an active appointment');
    }
    validateFutureSlot(input.starts_at, input.ends_at);
    const appointment = await queries.insertAppointment(input, db);
    if (input.engineer_id) await queries.openAssignment(appointment, input.engineer_id, actorId, db);
    return serialize(await queries.findAppointment(appointment.id, null, true, db), true);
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
    let assignmentStatus = current.assignment_status;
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
    if (status === 'confirmed' && assignmentStatus === 'rejected') {
      throw new AppError(409, 'Assign an engineer before confirming this appointment');
    }
    if (rescheduled && current.engineer_id) {
      await queries.closeAssignment(id, db);
      assignmentStatus = 'pending';
    }
    if (status === 'confirmed' && assignmentStatus === 'pending') {
      const assignment = await queries.currentAssignment(id, db);
      if (!assignment) throw new AppError(409, 'Assignment is no longer current');
      await queries.decideAssignment(assignment.id, 'accepted', actorId, null, db);
      assignmentStatus = 'accepted';
    }
    const updated = await queries.updateAppointment(id, {
      starts_at: startsAt, ends_at: endsAt, status, notes,
      engineer_id: current.engineer_id, assignment_status: assignmentStatus,
    }, db);
    if (rescheduled && current.engineer_id) await queries.openAssignment(updated, current.engineer_id, actorId, db);
    if (!activeStatuses.includes(status)) await queries.closeAssignment(id, db);
    return serialize(await queries.findAppointment(id, null, true, db), true);
  });
}

async function requireEngineer(id, db) {
  if (!await queries.lockEngineer(id, db)) throw new AppError(400, 'Select an active engineer');
}

async function lockAppointmentContext(id, db) {
  const parent = await queries.findAppointmentConsultationId(id, db);
  if (!parent) throw new AppError(404, 'Appointment not found');
  const consultation = await lockConsultation(parent, db);
  const appointment = await queries.lockAppointment(id, db);
  if (!consultation || !appointment) throw new AppError(404, 'Appointment not found');
  return { consultation, appointment };
}

export function getAssignedAppointments(engineerId, filters) {
  return getPage(filters, null, false, engineerId);
}

export async function getAssignedAppointment(id, engineerId) {
  const appointment = await queries.findAppointment(id, null, false, undefined, engineerId);
  if (!appointment) throw new AppError(404, 'Appointment not found');
  return serialize(appointment, false);
}

async function historyPage(filters, scope, admin) {
  const { page, limit } = filters;
  const { assignments, total } = await queries.listAssignments({ ...filters, ...scope });
  return { assignments: assignments.map(item => {
    const result = { ...item };
    for (const field of ['starts_at','ends_at','assigned_at','decided_at','ended_at']) {
      if (result[field] != null) result[field] = new Date(result[field]).toISOString();
    }
    if (!admin) { delete result.assigned_by; delete result.decision_by; }
    return result;
  }), pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } };
}

export async function getAssignmentHistory(id, filters) {
  if (!await queries.findAppointment(id, null, true)) throw new AppError(404, 'Appointment not found');
  return historyPage(filters, { appointmentId: id }, true);
}

export function getOwnAssignmentHistory(engineerId, filters) {
  return historyPage(filters, { engineerId }, false);
}

export function assignEngineer(id, engineerId, actorId) {
  return calendarTransaction(actorId, async db => {
    await requireEngineer(engineerId, db);
    const { consultation, appointment } = await lockAppointmentContext(id, db);
    if (consultation.status !== 'reviewed' || !activeStatuses.includes(appointment.status)) {
      throw new AppError(409, 'Only open appointments can be assigned');
    }
    if (appointment.engineer_id === engineerId) {
      return serialize(await queries.findAppointment(id, null, true, db), true);
    }
    validateFutureSlot(appointment.starts_at.toISOString(), appointment.ends_at.toISOString());
    await queries.closeAssignment(id, db);
    const updated = await queries.updateAppointment(id, {
      ...appointment, engineer_id: engineerId, assignment_status: 'pending', status: 'scheduled',
    }, db);
    await queries.openAssignment(updated, engineerId, actorId, db);
    return serialize(await queries.findAppointment(id, null, true, db), true);
  });
}

export function respondToAssignment(id, input, actorId) {
  return calendarTransaction(actorId, async db => {
    const { consultation, appointment } = await lockAppointmentContext(id, db);
    if (appointment.engineer_id !== actorId) throw new AppError(404, 'Appointment not found');
    if (consultation.status !== 'reviewed' || !activeStatuses.includes(appointment.status)) {
      throw new AppError(409, 'Appointment is no longer open');
    }
    const assignment = await queries.currentAssignment(id, db);
    if (!assignment || assignment.id !== input.assignment_id || assignment.engineer_id !== actorId) {
      throw new AppError(409, 'Assignment has changed; refresh the appointment');
    }
    if (input.decision === 'complete') {
      if (assignment.decision !== 'accepted' || appointment.status !== 'confirmed') {
        throw new AppError(409, 'Only confirmed appointments can be completed');
      }
      if (appointment.ends_at.getTime() > Date.now()) throw new AppError(409, 'Cannot complete an appointment before its end time');
      await queries.updateAppointment(id, { ...appointment, status: 'completed' }, db);
      await queries.closeAssignment(id, db);
    } else {
      if (assignment.decision !== 'pending' || appointment.status !== 'scheduled') {
        throw new AppError(409, 'Assignment has already been decided');
      }
      if (input.decision === 'accept' && appointment.ends_at.getTime() <= Date.now()) {
        throw new AppError(409, 'Cannot accept an appointment that has already ended');
      }
      const accepted = input.decision === 'accept';
      await queries.decideAssignment(assignment.id, accepted ? 'accepted' : 'rejected', actorId, input.reason, db);
      await queries.updateAppointment(id, {
        ...appointment, status: accepted ? 'confirmed' : 'scheduled',
        engineer_id: accepted ? actorId : null, assignment_status: accepted ? 'accepted' : 'rejected',
      }, db);
      if (!accepted) return { id, assignment_id: assignment.id, assignment_status: 'rejected', status: 'scheduled' };
    }
    return serialize(await queries.findAppointment(id, null, false, db, actorId), false);
  }, 'engineer');
}