// Shared policy for new addresses and contact submissions. Existing logins retain their email.
// Format checks cannot establish that a Gmail mailbox exists or belongs to the sender.
export function registrationEmailIssue(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!email.endsWith('@gmail.com')) return 'Use a Gmail address ending in @gmail.com.';
  const local = email.slice(0, -10);
  // A Gmail username (letters, digits, dots) with optional plus addressing.
  if (!/^[a-z0-9]+(?:\.[a-z0-9]+)*(?:\+[a-z0-9._-]+)?$/.test(local) || local.split('+')[0].length > 30 || local.length > 64) return 'Enter a valid Gmail address.';
  return null;
}
export function phoneIssue(value) {
  return typeof value === 'string' && value.length === 10 && /^[0-9]{10}$/.test(value) ? null : 'Phone number must contain exactly 10 digits (0–9), without spaces or symbols.';
}
