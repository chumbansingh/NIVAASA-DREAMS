import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { dashboardPath } from '../context/roleRoutes.js';
import { passwordPayload } from '../services/securityApi.js';
import { FormError } from '../components/BusinessUI.jsx';
import PasswordField from '../components/PasswordField.jsx';

export default function ChangePassword() {
  const { user, changePassword } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ current: '', next: '', confirmation: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const lock = useRef(false);
  const field = (name, label, autoComplete) => <PasswordField label={label} name={name} autoComplete={autoComplete} value={form[name]} onChange={e => setForm(old => ({ ...old, [name]: e.target.value }))} />;
  async function submit(event) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(null);
    try {
      await changePassword(passwordPayload(form.current, form.next, form.confirmation));
      setForm({ current: '', next: '', confirmation: '' });
      navigate('/login', { replace: true, state: { passwordChanged: true } });
    } catch (error) { setError(error); }
    finally { lock.current = false; setBusy(false); }
  }
  return <main className="nd-auth"><aside className="nd-auth-aside"><img src="/brand/architecture-960.webp" alt="" width="960" height="485"/><div><span className="nd-eyebrow nd-eyebrow--light">ACCOUNT SECURITY</span><h2>Keep your account secure.</h2><p>Choose a password that you do not use elsewhere.</p></div></aside><div className="nd-auth-panel"><form className="nd-auth-form" onSubmit={submit}><span className="nd-eyebrow">ACCOUNT SECURITY</span><h1>{user.password_change_required ? 'Set your own password.' : 'Change password.'}</h1><p>{user.password_change_required ? 'Your temporary credential only permits password setup. Complete this step to access your workspace.' : 'Verify your current password to make a change.'} All existing sessions will be signed out.</p><FormError error={error}/><fieldset disabled={busy} className="nd-security-fields">{field('current','Current or temporary password','current-password')}{field('next','New password','new-password')}{field('confirmation','Confirm new password','new-password')}<small>At least 12 characters, maximum 72 UTF-8 bytes.</small><button className="nd-button" type="submit">{busy ? 'Saving…' : 'Change password'}</button></fieldset>{!user.password_change_required && <Link to={dashboardPath(user.role)}>Return to workspace</Link>}</form></div></main>;
}
