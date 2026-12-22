import { useState } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { dashboardPath } from '../context/roleRoutes.js';
import { Arrow, PageState } from './UI.jsx';

const initial = { full_name: '', email: '', phone: '', password: '', confirmation: '' };

export default function AuthForm({ registration = false }) {
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);
  const update = event => setForm(previous => ({ ...previous, [event.target.name]: event.target.value }));
  if (loading) return <PageState title="Checking your session" loading />;
  if (user) return <Navigate to={user.password_change_required ? "/change-password" : dashboardPath(user.role)} replace />;

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (registration && form.password !== form.confirmation) { setError('Passwords do not match.'); return; }
    if (new TextEncoder().encode(form.password).length > 72 || (registration && Array.from(form.password).length < 12)) { setError('Use a password of at least 12 characters and no more than 72 UTF-8 bytes.'); return; }
    setBusy(true);
    try {
      const account = registration ? await register({ full_name: form.full_name.trim(), email: form.email.trim(), password: form.password, ...(form.phone.trim() ? { phone: form.phone.trim() } : {}) }) : await login(form.email.trim(), form.password);
      navigate(account.password_change_required ? "/change-password" : dashboardPath(account.role), { replace: true });
    } catch (error) { setError(error.errors?.length ? `${error.message}: ${error.errors.map(e => e.message).join('; ')}` : error.message); }
    finally { setBusy(false); }
  }

  return <main className="nd-auth"><aside className="nd-auth-aside"><img src="/brand/architecture.webp" srcSet="/brand/architecture-640.webp 640w, /brand/architecture-960.webp 960w, /brand/architecture.webp 1800w" sizes="(max-width: 820px) 100vw, 40vw" alt="" width="1800" height="910" /><div><span className="nd-eyebrow nd-eyebrow--light">YOUR NIVAASA WORKSPACE</span><h2>Good projects<br />begin together.</h2><p>One account. A dedicated workspace for your role.</p></div></aside>
    <div className="nd-auth-panel"><form onSubmit={submit} className="nd-auth-form"><span className="nd-eyebrow">{registration ? 'CLIENT REGISTRATION' : 'WELCOME BACK'}</span><h1>{registration ? 'Create an account.' : 'Sign in.'}</h1><p>{registration ? 'Create your client account to track enquiries and appointments.' : 'Clients, engineers and administrators use the same secure sign-in.'}</p>
      {location.state?.passwordChanged && <p className="nd-success-message" role="status">Password changed. Sign in with your new password.</p>}
      {error && <p className="nd-form-error" role="alert">{error}</p>}
      {registration && <label>Full name<input required name="full_name" autoComplete="name" value={form.full_name} maxLength={100} onChange={update} /></label>}
      <label>Email address<input required name="email" type="email" autoComplete="email" value={form.email} maxLength={150} onChange={update} /></label>
      {registration && <label>Phone number (optional)<input name="phone" type="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={update} /></label>}
      <label>Password<span className="nd-password"><input required name="password" type={show ? 'text' : 'password'} autoComplete={registration ? 'new-password' : 'current-password'} value={form.password} onChange={update} /><button type="button" className="nd-text-button" onClick={()=>setShow(v=>!v)} aria-label={show?'Hide password':'Show password'}>{show?'Hide':'Show'}</button></span></label>
      {registration && <><small>At least 12 characters; maximum 72 UTF-8 bytes.</small><label>Confirm password<input required name="confirmation" type={show?'text':'password'} autoComplete="new-password" value={form.confirmation} onChange={update} /></label></>}
      <button className="nd-button nd-button--primary" disabled={busy} type="submit">{busy ? 'Please wait…' : registration ? 'Create account' : 'Sign in'}<Arrow /></button>
      <p>{registration ? 'Already have an account?' : 'New client?'} <Link to={registration?'/login':'/register'}>{registration?'Sign in':'Create an account'}</Link></p>
      {!registration && <p>Forgot your password? <Link to="/contact">Contact the office for verified account recovery.</Link> Never send passwords through the contact form.</p>}
    </form></div></main>;
}
