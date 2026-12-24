import { success } from '../utils/http.js';
import * as appointments from '../services/appointmentService.js';

export async function getMyAppointments(req, res) {
  return success(res, await appointments.getOwnAppointments(req.user.id, req.validated.query),
    'Appointments retrieved');
}
export async function getAllAppointments(req, res) {
  return success(res, await appointments.getAdminAppointments(req.validated.query),
    'Appointments retrieved');
}
export async function getAppointmentById(req, res) {
  return success(res, await appointments.getAppointment(req.validated.params.id, req.user),
    'Appointment retrieved');
}
export async function createAppointment(req, res) {
  return success(res, await appointments.scheduleAppointment(req.validated.body, req.user.id),
    'Appointment scheduled', 201);
}
export async function updateAppointment(req, res) {
  return success(res, await appointments.editAppointment(req.validated.params.id, req.validated.body, req.user.id),
    'Appointment updated');
}

export async function getAssignedAppointments(req, res) {
  return success(res, await appointments.getAssignedAppointments(req.user.id, req.validated.query), 'Assigned appointments retrieved');
}
export async function getAssignedAppointment(req, res) {
  return success(res, await appointments.getAssignedAppointment(req.validated.params.id, req.user.id), 'Appointment retrieved');
}
export async function assignEngineer(req, res) {
  return success(res, await appointments.assignEngineer(req.validated.params.id, req.validated.body.engineer_id, req.user.id), 'Engineer assigned');
}
export async function getAssignmentHistory(req, res) {
  return success(res, await appointments.getAssignmentHistory(req.validated.params.id, req.validated.query), 'Assignment history retrieved');
}
export async function respondToAssignment(req, res) {
  return success(res, await appointments.respondToAssignment(req.validated.params.id, req.validated.body, req.user.id), 'Appointment decision recorded');
}

export async function getOwnAssignmentHistory(req, res) {
  return success(res, await appointments.getOwnAssignmentHistory(req.user.id, req.validated.query), 'Assignment history retrieved');
}