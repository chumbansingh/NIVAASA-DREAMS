import { checkedEmail, checkedPhone } from './businessApi.js';
import api, { ApiError } from './api.js';
import { queryPath, safeImage } from './businessApi.js';
const list = path => (filters, options) => api.get(queryPath(path, filters), options);
export function recordId(value) {
  if (!/^[1-9]\d{0,9}$/.test(String(value)) || Number(value) > 2147483647) throw new ApiError('Invalid record reference.', 400);
  return Number(value);
}
const detail = path => (id, options) => api.get(`${path}/${recordId(id)}`, options);
const patch = path => (id, body) => api.patch(`${path}/${recordId(id)}`, body);
const remove = path => id => api.delete(`${path}/${recordId(id)}`);
export const staff = {
  dashboard: options => api.get('/admin/dashboard', options),
  users: list('/users'),
  user: detail('/users'),
  userStatus: (id, is_active) => api.patch(`/users/${recordId(id)}/status`, {
    is_active
  }),
  engineers: list('/engineers'),
  engineer: detail('/engineers'),
  ownEngineer: options => api.get('/engineers/me', options),
  createEngineer: body => api.post('/engineers', body),
  updateEngineer: patch('/engineers'),
  services: list('/services/admin/all'),
  service: detail('/services/admin'),
  createService: body => api.post('/services', body),
  updateService: patch('/services'),
  deleteService: remove('/services'),
  projects: list('/projects/admin/all'),
  project: detail('/projects/admin'),
  createProject: body => api.post('/projects', body),
  updateProject: patch('/projects'),
  deleteProject: remove('/projects'),
  consultations: list('/consultations'),
  consultation: detail('/consultations'),
  consultationStatus: (id, status) => api.patch(`/consultations/${recordId(id)}/status`, {
    status
  }),
  appointments: list('/appointments'),
  appointment: detail('/appointments'),
  createAppointment: body => api.post('/appointments', body),
  updateAppointment: patch('/appointments'),
  assign: (id, engineer_id) => api.patch(`/appointments/${recordId(id)}/assign`, {
    engineer_id: recordId(engineer_id)
  }),
  history: (id, filters, options) => list(`/appointments/${recordId(id)}/assignments`)(filters, options),
  assigned: list('/appointments/assigned'),
  assignedDetail: detail('/appointments/assigned'),
  ownHistory: list('/appointments/assigned/history'),
  decide: (id, assignmentId, decision, reason) => api.patch(`/appointments/assigned/${recordId(id)}/decision`, decisionPayload(assignmentId, decision, reason)),
  messages: list('/messages'),
  message: detail('/messages'),
  messageRead: (id, is_read) => api.patch(`/messages/${recordId(id)}/read`, {
    is_read
  }),
  deleteMessage: remove('/messages'),
  activity: list('/admin/activity')
};
const optional = value => String(value ?? '').trim() || null;
const required = (value, label) => {
  const result = optional(value);
  if (!result) throw new ApiError(`${label} is required.`, 400);
  return result;
};
function image(value) {
  const v = optional(value);
  if (v && (v.length > 2048 || !safeImage(v) || v.startsWith('/images/') && v.includes('..'))) throw new ApiError('Use an HTTPS image URL or a safe /images/ path.', 400);
  return v;
}
export function servicePayload(v) {
  return {
    title: required(v.title, 'Title'),
    description: optional(v.description),
    icon: optional(v.icon),
    image_url: image(v.image_url),
    is_active: Boolean(v.is_active)
  };
}
export function projectPayload(v) {
  const images = String(v.images ?? '').split(/\r?\n/).map(image).filter(Boolean);
  if (images.length > 20) throw new ApiError('Use at most 20 gallery images.', 400);
  if (v.start_date && v.completion_date && v.start_date > v.completion_date) throw new ApiError('Completion date cannot precede start date.', 400);
  return {
    title: required(v.title, 'Title'),
    description: optional(v.description),
    location: optional(v.location),
    category: optional(v.category),
    status: v.status,
    client_name: optional(v.client_name),
    start_date: optional(v.start_date),
    completion_date: optional(v.completion_date),
    cover_image: image(v.cover_image),
    images,
    is_published: Boolean(v.is_published)
  };
}
export function professionalPayload(v) {
  return {
    discipline: required(v.discipline, 'Discipline'),
    designation: optional(v.designation),
    specialization: optional(v.specialization)
  };
}
export function engineerPayload(v) {
  const password = String(v.password ?? '');
  if ([...password].length < 12 || new TextEncoder().encode(password).length > 72) throw new ApiError('Password must contain at least 12 characters and at most 72 UTF-8 bytes.', 400);
  return {
    full_name: required(v.full_name, 'Full name'),
    email: checkedEmail(v.email),
    password,
    ...(checkedPhone(v.phone) ? {
      phone: checkedPhone(v.phone)
    } : {}),
    ...professionalPayload(v)
  };
}
// datetime-local contains no timezone. Always interpret the entered time as Nepal time.
export function nepalTimestamp(value) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?$/.test(value)) throw new ApiError('Enter a valid Nepal date and time.', 400);
  const date = new Date(`${value}+05:45`);
  if (!Number.isFinite(date.getTime()) || nepalInput(date.toISOString()).slice(0, 16) !== value.slice(0, 16)) throw new ApiError('Invalid Nepal date and time.', 400);
  return date.toISOString();
}
export function nepalInput(value) {
  if (!value || !Number.isFinite(Date.parse(value))) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kathmandu',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date(value));
  const p = k => parts.find(x => x.type === k).value;
  return `${p('year')}-${p('month')}-${p('day')}T${p('hour')}:${p('minute')}:${p('second')}`;
}
export function slotPayload(v) {
  const starts_at = nepalTimestamp(v.starts_at),
    ends_at = nepalTimestamp(v.ends_at);
  if (Date.parse(ends_at) <= Date.parse(starts_at)) throw new ApiError('End time must be after start time.', 400);
  return {
    starts_at,
    ends_at
  };
}
export function appointmentPayload(v, consultationId) {
  return {
    consultation_id: recordId(consultationId),
    engineer_id: recordId(v.engineer_id),
    ...slotPayload(v),
    notes: optional(v.notes)
  };
}
export function decisionPayload(id, decision, reason) {
  const assignment_id = recordId(id);
  if (!['accept', 'reject', 'complete'].includes(decision)) throw new ApiError('Invalid decision.', 400);
  return {
    assignment_id,
    decision,
    ...(decision === 'reject' ? {
      reason: required(reason, 'Rejection reason')
    } : {})
  };
}
export async function activeEngineers(options) {
  const records = [];
  let page = 1;
  for (;;) {
    const result = await staff.engineers({
      page,
      limit: 100,
      status: 'active'
    }, options);
    records.push(...result.engineers);
    if (page >= result.pagination.total_pages) break;
    page++;
  }
  return [...new Map(records.map(r => [r.id, r])).values()];
}
export function appointmentActions(row, now = Date.now()) {
  const ended = Date.parse(row.ends_at) <= now;
  const active = ['scheduled', 'confirmed'].includes(row.status);
  return {
    active,
    accept: row.status === 'scheduled' && row.assignment_status === 'pending' && !ended,
    reject: row.status === 'scheduled' && row.assignment_status === 'pending',
    complete: row.status === 'confirmed' && row.assignment_status === 'accepted' && ended,
    confirm: row.status === 'scheduled' && row.assignment_status !== 'rejected' && !ended,
    adminComplete: row.status === 'confirmed' && ended,
    reassign: active && Date.parse(row.starts_at) > now
  };
}
