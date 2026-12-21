import { AppError } from '../utils/http.js';
import { listServices, findServiceById, insertService, updateService } from '../db/queries/serviceQueries.js';

async function getPage({ page, limit, search }, active) {
  const { services, total } = await listServices({
    search, active, limit, offset: (page - 1) * limit,
  });
  return {
    services,
    pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
  };
}

export function getPublicServices(filters) {
  return getPage(filters, true);
}

export function getAdminServices(filters) {
  const active = filters.status === undefined ? null : filters.status === 'active';
  return getPage(filters, active);
}

export async function getService(id, activeOnly = true) {
  const service = await findServiceById(id, activeOnly);
  if (!service) throw new AppError(404, 'Service not found');
  return service;
}

export function addService(input) {
  return insertService(input);
}

export async function editService(id, input) {
  const service = await updateService(id, input);
  if (!service) throw new AppError(404, 'Service not found');
  return service;
}

export function deactivateService(id) {
  return editService(id, { is_active: false });
}