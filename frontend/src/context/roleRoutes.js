export function dashboardPath(role) {
  switch (role) {
    case 'admin': return '/admin/dashboard';
    case 'engineer': return '/engineer/dashboard';
    case 'client': return '/profile';
    default: return '/';
  }
}

export function isValidUser(user) {
  return Boolean(user && Number.isInteger(user.id) && typeof user.full_name === 'string' && ['client', 'engineer', 'admin'].includes(user.role));
}