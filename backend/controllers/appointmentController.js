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