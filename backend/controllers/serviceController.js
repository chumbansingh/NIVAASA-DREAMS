import { success } from '../utils/http.js';
import * as services from '../services/serviceService.js';

export async function getServices(req, res) {
  const data = await services.getPublicServices(req.validated.query);
  return success(res, data, 'Services retrieved');
}

export async function getAllServicesAdmin(req, res) {
  const data = await services.getAdminServices(req.validated.query);
  return success(res, data, 'Services retrieved');
}

export async function getServiceById(req, res) {
  const data = await services.getService(req.validated.params.id);
  return success(res, data, 'Service retrieved');
}

export async function getAdminServiceById(req, res) {
  const data = await services.getService(req.validated.params.id, false);
  return success(res, data, 'Service retrieved');
}

export async function createService(req, res) {
  const data = await services.addService(req.validated.body, req.user.id);
  return success(res, data, 'Service created', 201);
}

export async function updateService(req, res) {
  const data = await services.editService(req.validated.params.id, req.validated.body, req.user.id);
  return success(res, data, 'Service updated');
}

export async function deleteService(req, res) {
  const data = await services.deactivateService(req.validated.params.id, req.user.id);
  return success(res, { id: data.id }, 'Service deactivated');
}