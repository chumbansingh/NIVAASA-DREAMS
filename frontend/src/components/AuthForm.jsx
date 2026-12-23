import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { postAuthPath } from '../context/roleRoutes.js';
import { registrationEmailIssue, phoneIssue } from '../services/registrationEmailPolicy.js';
import PasswordField from './PasswordField.jsx';
import { Arrow, PageState } from './UI.jsx';

const initial = { full_name: '', email: '', phone: '', password: '', confirmation: '' };

export default function AuthForm({ registration = false }) {
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const from = location.state?.from;
  const emailIssue = registration && form.email ? registrationEmailIssue(form.email) : null;
  const update = event => { setError(''); setForm(previous => ({ ...previous, [event.target.name]: event.target.value })); };
  if (loading) return <PageState title="Checking your session" loading />;
  if (user) return <Navigate to={postAuthPath(user, from)} replace />;

  async function submit(event) {
    event.preventDefault();
    if (lock.current) return;
    setError('');
    if (emailIssue) { setError(emailIssue); return; }
    if (registration && form.phone && phoneIssue(form.phone)) { setError(phoneIssue(form.phone)); return; }
    if (registration && form.password !== form.confirmation) { setError('Passwords do not match.'); return; }
    if (new TextEncoder().encode(form.password).length > 72 || (registration && Array.from(form.password).length < 12)) { setError('Use a password of at least 12 characters and no more than 72 UTF-8 bytes.'); return; }
    lock.current = true; setBusy(true);
    try {
      const account = registration ? await register({ full_name: form.full_name.trim(), email: form.email.trim(), password: form.password, ...(form.phone ? { phone: form.phone } : {}) }) : await login(form.email.trim(), form.password);
      navigate(postAuthPath(account, from), { replace: true });
    } catch (error) { setError(error.errors?.length ? `${error.message}: ${error.errors.map(e => e.message).join('; ')}` : error.message); }
    finally { lock.current = false; setBusy(false); }
  }

  return <main className="nd-auth"><aside className="nd-auth-aside"><img src="/brand/architecture.webp" srcSet="/brand/architecture-640.webp 640w, /brand/architecture-960.webp 960w, /brand/architecture.webp 1800w" sizes="(max-width: 820px) 100vw, 40vw" alt="" width="1800" height="910" /><div><span className="nd-eyebrow nd-eyebrow--light">YOUR NIVAASA WORKSPACE</span><h2>Good projects<br />begin together.</h2><p>One account. A dedicated workspace for your role.</p></div></aside>
    <div className="nd-auth-panel"><form onSubmit={submit} className="nd-auth-form"><span className="nd-eyebrow">{registration ? 'CLIENT REGISTRATION' : 'WELCOME BACK'}</span><h1>{registration ? 'Create an account.' : 'Sign in.'}</h1><p>{registration ? 'Create your client account to track enquiries and appointments.' : 'Clients, engineers and administrators use the same secure sign-in.'}</p>
      {typeof from === 'string' && from.startsWith('/consultation') && <p className="nd-auth-notice" role="status">Sign in or create a client account to continue your consultation request.</p>}
      {location.state?.emailChanged && <p className="nd-success-message" role="status">Email updated. Sign in with your new Gmail address.</p>}
      {location.state?.passwordChanged && <p className="nd-success-message" role="status">Password changed. Sign in with your new password.</p>}
      {error && <p className="nd-form-error" role="alert">{error}</p>}
      {registration && <label>Full name<input required name="full_name" disabled={busy} autoComplete="name" value={form.full_name} maxLength={100} onChange={update} /></label>}
      <label>{registration ? 'Gmail address' : 'Email address'}<input required name="email" disabled={busy} type="email" autoComplete="email" value={form.email} maxLength={150} spellCheck={false} autoCapitalize="none" aria-invalid={Boolean(emailIssue)} aria-describedby={emailIssue ? "nd-email-hint" : undefined} onChange={update} /></label>{emailIssue && <small className="nd-inline-error" id="nd-email-hint" role="status">{emailIssue}</small>}
      {registration && <label>Phone number (optional, 10 digits)<input name="phone" disabled={busy} type="tel" inputMode="numeric" pattern="[0-9]{10}" title="Exactly 10 digits" autoComplete="tel" maxLength={10} minLength={10} value={form.phone} onChange={update} /></label>}
      <PasswordField label="Password" name="password" autoComplete={registration ? 'new-password' : 'current-password'} value={form.password} onChange={update} disabled={busy} />
      {registration && <><small>At least 12 characters; maximum 72 UTF-8 bytes.</small><PasswordField label="Confirm password" name="confirmation" autoComplete="new-password" value={form.confirmation} onChange={update} disabled={busy} /></>}
      <button className="nd-button nd-button--primary" disabled={busy || Boolean(emailIssue)} type="submit">{busy ? 'Please wait…' : registration ? 'Create account' : 'Sign in'}<Arrow /></button>
      <p>{registration ? 'Already have an account?' : 'New client?'} <Link to={registration?'/login':'/register'} state={{ from }}>{registration?'Sign in':'Create an account'}</Link></p>
      {!registration && <p>Forgot your password? <Link to="/contact">Contact the office for verified account recovery.</Link> Never send passwords through the contact form.</p>}
    </form></div></main>;
}
