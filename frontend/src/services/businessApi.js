import api, { ApiError } from './api.js';
import { registrationEmailIssue, phoneIssue } from './registrationEmailPolicy.js';

export function queryPath(path, filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== '' && value != null) params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}
const list = (path, filters, options) => api.get(queryPath(path, filters), options);
export const business = {
  services: (filters, options) => list('/services', filters, options),
  projects: (filters, options) => list('/projects', filters, options),
  project: async (id, options) => {
    if (!/^[1-9]\d{0,9}$/.test(String(id)) || Number(id) > 2147483647) throw new ApiError('Invalid project reference.', 400);
    return api.get(`/projects/${id}`, options);
  },
  consultation: data => api.post('/consultations', data),
  message: data => api.post('/messages', data),
  consultations: (filters, options) => list('/consultations/me', filters, options),
  appointments: (filters, options) => list('/appointments/me', filters, options),
  notifications: (filters, options) => list('/notifications', filters, options),
  notificationRead: (id, is_read) => api.patch(`/notifications/${id}/read`, { is_read }),
  notificationsReadAll: () => api.patch('/notifications/read-all'),
  profile: (options) => api.get('/users/me', options),
  updateProfile: data => api.patch('/users/me', data),
  changeEmail: data => api.patch('/users/me/email', data),
};
export function nepalDate(value = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(value);
  const get = type => parts.find(part => part.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function nepalTime(value) {
  if (!value || !Number.isFinite(Date.parse(value))) return 'Not available';
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}
const optional = value => String(value ?? '').trim() || null;
export function checkedEmail(value) {
  const issue = registrationEmailIssue(value);
  if (issue) throw new ApiError(issue, 400);
  return value.trim().toLowerCase();
}
export function checkedPhone(value) {
  if (value == null || value === '') return null;
  const issue = phoneIssue(value);
  if (issue) throw new ApiError(issue, 400);
  return value;
}
export function consultationPayload(values, user) {
  if (!user?.email || !['client', 'admin'].includes(user.role)) throw new ApiError('Sign in with an eligible account to request a consultation.', 401);
  return { full_name: values.full_name.trim(), email: checkedEmail(user.email), phone: checkedPhone(values.phone), service_id: values.service_id ? Number(values.service_id) : null, project_type: optional(values.project_type), location: optional(values.location), budget_range: optional(values.budget_range), preferred_date: optional(values.preferred_date), message: optional(values.message) };
}
export function messagePayload(values) {
  return { name: values.name.trim(), email: checkedEmail(values.email), phone: checkedPhone(values.phone), subject: optional(values.subject), message: values.message.trim() };
}
export function appointmentLabel(row) {
  if (row.status === 'cancelled' || row.status === 'completed') return row.status;
  if (row.assignment_status === 'rejected') return 'Awaiting reassignment';
  if (row.assignment_status === 'pending') return 'Awaiting engineer';
  if (row.status === 'confirmed') return 'Confirmed';
  return 'Scheduled';
}
export function safeImage(value) {
  if (typeof value !== 'string' || /[\s\\]/.test(value)) return null;
  if (/^\/images\/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(value)) return value;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? value : null; } catch { return null; }
}
export async function allServices(options) {
  const first = await business.services({ page: 1, limit: 100 }, options);
  const records = [...first.services];
  for (let page = 2; page <= first.pagination.total_pages; page++) {
    const next = await business.services({ page, limit: 100 }, options);
    records.push(...next.services);
  }
  return [...new Map(records.map(row => [row.id, row])).values()];
}
