import api from './api.js';

export function passwordPayload(current, next, confirmation) {
  if (!current || new TextEncoder().encode(current).length > 72) throw new Error('Enter your current password.');
  if (Array.from(next).length < 12 || new TextEncoder().encode(next).length > 72) throw new Error('Use at least 12 characters and no more than 72 UTF-8 bytes.');
  if (next !== confirmation) throw new Error('New passwords do not match.');
  if (next === current) throw new Error('Choose a different password.');
  return { current_password: current, new_password: next };
}

export const security = {
  changePassword: data => api.patch('/auth/password', data),
  resetPassword: (id, adminPassword) => {
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw new Error('Invalid account reference.');
    return api.post(`/users/${id}/password-reset`, { admin_password: adminPassword });
  },
};
