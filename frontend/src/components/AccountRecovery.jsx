import { useState, useRef } from 'react';
import { security } from '../services/securityApi.js';
import { nepalTime } from '../services/businessApi.js';
import { FormError } from './BusinessUI.jsx';
import PasswordField from './PasswordField.jsx';

// The returned temporary credential is displayed only in local component state.
// Never store it in localStorage, URLs, browser logs or audit data.
export default function AccountRecovery({ row }) {
  const [open, setOpen] = useState(false);
  const [verified, setVerified] = useState(false);
  const [password, setPassword] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  if (!row.is_active || row.role === 'admin') return null;
  function close() { setOpen(false); setVerified(false); setPassword(''); setReceipt(null); setError(null); }
  async function submit(event) {
    event.preventDefault();
    if (!verified || lock.current) return;
    lock.current = true; setBusy(true); setError(null);
    try { setReceipt(await security.resetPassword(row.id, password)); setPassword(''); }
    catch (error) { setError(error); }
    finally { lock.current = false; setBusy(false); }
  }
  if (!open) return <button type="button" className="nd-button nd-button--outline" onClick={() => setOpen(true)}>Issue temporary password</button>;
  return <section className="nd-portal-panel nd-security-panel"><h3>Account recovery — {row.full_name}</h3>{receipt ? <><p role="status">Temporary password issued. Previous sessions have been revoked.</p><label className="nd-field">Temporary password<input readOnly value={receipt.temporary_password} autoComplete="off" spellCheck={false}/></label><p>Expires {nepalTime(receipt.expires_at)} (Nepal time). Deliver it directly to the verified account owner over a secure channel. Do not email it, put it in logs, or leave it on screen.</p><button type="button" className="nd-button" onClick={close}>Dismiss credential</button></> : <form className="nd-business-form" onSubmit={submit}><p>This immediately replaces the user's current password. Confirm their identity using your approved offline verification process before proceeding.</p><FormError error={error}/><fieldset disabled={busy} className="nd-security-fields"><label className="nd-security-check"><input type="checkbox" required checked={verified} onChange={e => setVerified(e.target.checked)}/> I have verified the account owner's identity and authorization.</label><PasswordField label="Your administrator password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)}/><div className="nd-actions"><button className="nd-button" type="submit" disabled={!verified || busy}>{busy ? 'Issuing…' : 'Reset password'}</button><button className="nd-button nd-button--outline" type="button" onClick={close}>Cancel</button></div></fieldset></form>}</section>;
}
