import { success } from '../utils/http.js';
import * as consultations from '../services/consultationService.js';

export async function createConsultation(req, res) {
  return success(res, await consultations.submitConsultation(req.validated.body, req.user, req.credentialVersion),
    'Consultation request submitted', 201);
}
export async function getMyConsultations(req, res) {
  return success(res, await consultations.getOwnConsultations(req.user.id, req.validated.query),
    'Consultations retrieved');
}
export async function getAllConsultations(req, res) {
  return success(res, await consultations.getAdminConsultations(req.validated.query),
    'Consultations retrieved');
}
export async function getConsultationById(req, res) {
  return success(res, await consultations.getConsultation(req.validated.params.id, req.user),
    'Consultation retrieved');
}
export async function updateConsultationStatus(req, res) {
  return success(res, await consultations.changeConsultationStatus(
    req.validated.params.id, req.validated.body.status, req.user.id), 'Consultation status updated');
}
