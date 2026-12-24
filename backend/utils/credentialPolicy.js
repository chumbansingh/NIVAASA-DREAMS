import { AppError } from './http.js';

export function requireCurrentCredential(record, version) {
  if (!Number.isInteger(version) || version < 0 || !record?.is_active ||
      record.credential_valid !== true || record.credential_version !== version) {
    throw new AppError(401, 'Invalid or expired session');
  }
}

export function requireBusinessAccess(user) {
  if (user.password_change_required) throw new AppError(403, 'Change your temporary password before continuing');
}

// Explicit allowlist, independent of future database columns.
export function safeSessionUser(record) {
  const { id, full_name, email, phone, role, is_active, created_at, password_change_required } = record;
  return { id, full_name, email, phone, role, is_active, created_at, password_change_required: password_change_required === true };
}
