// Conservative, exact-domain typo policy for new accounts only. Do not silently
// rewrite an address or restrict registration to public webmail providers.
const commonTypos = Object.freeze({
  'gml.com': 'gmail.com', 'gmil.com': 'gmail.com', 'gmai.com': 'gmail.com',
  'gmal.com': 'gmail.com', 'gmaill.com': 'gmail.com', 'gnail.com': 'gmail.com',
  'gmail.con': 'gmail.com', 'gmail.comm': 'gmail.com', 'gmail.cmo': 'gmail.com',
  'hotmial.com': 'hotmail.com', 'outlok.com': 'outlook.com', 'yaho.com': 'yahoo.com',
});
export function registrationEmailIssue(value) {
  if (typeof value !== 'string') return null;
  const domain = value.trim().toLowerCase().split('@').pop();
  return Object.hasOwn(commonTypos, domain)
    ? `Check the email domain. Did you mean @${commonTypos[domain]}?`
    : null;
}
