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

// Only a known internal continuation is accepted; never redirect to arbitrary URLs.
export function postAuthPath(user, from) {
  if (user.password_change_required) return '/change-password';
  if (from === '/account/profile') return from;
  if (['client', 'admin'].includes(user.role) && typeof from === 'string') {
    if (from === '/consultation') return from;
    const match = /^\/consultation\?service_id=([1-9]\d{0,9})$/.exec(from);
    if (match && Number(match[1]) <= 2147483647) return from;
  }
  return dashboardPath(user.role);
}
