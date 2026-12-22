import { useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { allServices, business, consultationPayload, nepalDate } from '../services/businessApi.js';
import { useRemote } from '../hooks/useRemote.js';
import { PageIntro, Field, FormError, Receipt, RemoteState } from '../components/BusinessUI.jsx';
import { ActionLink } from '../components/UI.jsx';
const defaults = (user, service) => ({ full_name: user?.full_name || '', email: user?.email || '', phone: user?.phone || '', service_id: service || '', project_type: '', location: '', budget_range: '', preferred_date: '', message: '' });
function ConsultationForm({ user, service }) {
  const [values, setValues] = useState(() => defaults(user, service));
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const services = useRemote(allServices);
  const change = e => setValues(old => ({ ...old, [e.target.name]: e.target.value }));
  async function submit(e) {
    e.preventDefault(); if (lock.current) return;
    lock.current = true; setBusy(true); setError(null);
    try { setReceipt(await business.consultation(consultationPayload(values, user))); }
    catch (error) { setError(error); }
    finally { lock.current = false; setBusy(false); }
  }
  if (receipt) return <><Receipt type="consultation request" id={receipt.id} onReset={()=>{setReceipt(null);setValues(defaults(user,service));}} />{user?.role === 'client' && <ActionLink to="/profile">Track my requests</ActionLink>}</>;
  return <form className="nd-business-form" onSubmit={submit}><h2>Tell us about your project</h2><p>Fields marked * are required.</p><FormError error={error} /><div className="nd-form-grid"><Field label="Full name" name="full_name" required maxLength={100} value={values.full_name} onChange={change} autoComplete="name" /><Field label="Email" name="email" required type="email" maxLength={150} readOnly={Boolean(user)} value={values.email} onChange={change} autoComplete="email" /><Field label="Phone" name="phone" type="tel" maxLength={20} minLength={7} value={values.phone} onChange={change} autoComplete="tel" /><Field label="Service"><select name="service_id" value={values.service_id} onChange={change} disabled={services.loading || Boolean(services.error)}><option value="">Not sure yet / general consultation</option>{values.service_id && !services.data?.some(s=>String(s.id)===values.service_id) && <option value={values.service_id} disabled>Selected service #{values.service_id} (checking availability)</option>}{services.data?.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></Field><Field label="Project type" name="project_type" maxLength={100} value={values.project_type} onChange={change} placeholder="Residential, commercial…" /><Field label="Project location" name="location" maxLength={150} value={values.location} onChange={change} /><Field label="Estimated budget (optional)" name="budget_range" maxLength={100} value={values.budget_range} onChange={change} placeholder="e.g. NPR 50 lakh" /><Field label="Preferred date (Nepal time)" name="preferred_date" type="date" min={nepalDate()} value={values.preferred_date} onChange={change} /></div>{services.error && <RemoteState resource={services} />}{!services.loading && !services.error && values.service_id && !services.data?.some(s=>String(s.id)===values.service_id) && <p role="alert">The selected service is no longer available. Choose another or select general consultation.</p>}<Field label="Project requirements"><textarea name="message" rows={6} maxLength={5000} value={values.message} onChange={change} placeholder="Describe your requirements, site and expectations." /></Field><button className="nd-button" disabled={busy || (Boolean(values.service_id) && !services.data?.some(s=>String(s.id)===values.service_id))}>{busy ? 'Submitting…' : 'Submit consultation request'}</button></form>;
}
export default function Consultation() {
  const {user, loading, error, refresh} = useAuth();
  const [params] = useSearchParams();
  const raw = params.get('service_id');
  const service = raw && /^[1-9]\d{0,9}$/.test(raw) && Number(raw)<=2147483647 ? raw : '';
  return <main className="nd-business"><PageIntro eyebrow="START YOUR PROJECT" title="Every project starts with a conversation." description="Tell us what you have in mind. Our team will review your request and coordinate a suitable appointment." /><section className="nd-container nd-section nd-form-layout"><aside className="nd-form-aside"><h2>What happens next?</h2><ol><li>Submit your project requirements.</li><li>Our team reviews your request and proposes a meeting.</li><li>An engineer accepts the assignment and the appointment is confirmed.</li></ol>{!user && <p>Sign in before submitting if you want to track your requests online. Guest requests are not automatically linked to a future account.</p>}{!user && <ActionLink to="/login" variant="outline">Sign in</ActionLink>}</aside>{loading ? <div role="status" className="nd-data-state">Checking session…</div> : error ? <div role="alert" className="nd-data-state"><p>{error}</p><button className="nd-button" onClick={refresh}>Check session</button></div> : user?.role === 'engineer' ? <div className="nd-data-state"><h2>Engineer account</h2><p>Client consultation submissions are not available for engineer accounts.</p><ActionLink to="/engineer/dashboard">My workspace</ActionLink></div> : <ConsultationForm key={`${user?.id ?? 'guest'}-${service}`} user={user} service={service} />}</section></main>;
}