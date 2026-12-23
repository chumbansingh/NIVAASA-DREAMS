import PasswordField from './PasswordField.jsx';
import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { useRemote } from '../hooks/useRemote.js';
import { Field, FormError, RemoteState, Pagination, Status } from './BusinessUI.jsx';
import { business, nepalTime } from '../services/businessApi.js';
import { activeEngineers, staff } from '../services/staffApi.js';
export function Workspace({
  role,
  tabs,
  tab,
  onTab,
  children
}) {
  const {
    user
  } = useAuth();
  return <main className="nd-business nd-portal nd-staff"><header className="nd-inner-hero"><div className="nd-container"><span className="nd-eyebrow nd-eyebrow--light">{role.toUpperCase()} WORKSPACE</span><h1>{role === 'Admin' ? 'Management centre' : 'Engineering workspace'}</h1><p>Welcome, {user.full_name}. {role === 'Admin' ? 'Manage company operations and website content.' : 'Manage your assigned consultations and meeting schedule.'}</p></div></header><section className="nd-container nd-portal-content"><div className="nd-portal-layout"><nav className="nd-portal-nav" aria-label={`${role} workspace`}>{tabs.map(([id, label]) => <button type="button" key={id} className={tab === id ? 'is-active' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => onTab(id)}>{label}</button>)}</nav><div className="nd-portal-main">{children}</div></div></section></main>;
}
export function SelectField({
  label,
  value,
  onChange,
  options,
  empty,
  required = false,
  disabled = false
}) {
  return <Field label={label} required={required}><select required={required} disabled={disabled} value={value ?? ''} onChange={e => onChange(e.target.value)}>{empty !== undefined && <option value="">{empty}</option>}{options.map(o => typeof o === 'string' ? <option key={o} value={o}>{o.replaceAll('_', ' ')}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}</select></Field>;
}
export function Info({
  items
}) {
  return <dl className="nd-staff-info">{items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value == null || value === '' ? '—' : value}</dd></div>)}</dl>;
}
// A per-mounted action token guards rapid duplicate submissions without reading refs during render.
const inFlightActions = new WeakSet();
export function ActionBox({
  children,
  onSaved
}) {
  const [token] = useState(() => ({}));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState('');
  const run = useCallback(async (work, message = 'Changes saved.') => {
    if (inFlightActions.has(token)) return;
    inFlightActions.add(token);
    setBusy(true);
    setError(null);
    setSaved('');
    try {
      const data = await work();
      setSaved(message);
      onSaved?.(data);
    } catch (e) {
      setError(e);
    } finally {
      inFlightActions.delete(token);
      setBusy(false);
    }
  }, [onSaved, token]);
  return <div className="nd-staff-actions"><FormError error={error} />{saved && <p className="nd-success-message" role="status">{saved}</p>}{children({
      run,
      busy
    })}</div>;
}
export function Editor({
  title,
  initial,
  fields,
  onSubmit,
  onSaved,
  onCancel,
  submitLabel = 'Save changes'
}) {
  const [values, setValues] = useState(initial);
  const set = (name, value) => setValues(old => ({
    ...old,
    [name]: value
  }));
  return <ActionBox onSaved={onSaved}>{({
      run,
      busy
    }) => <form className="nd-staff-form" onSubmit={e => {
      e.preventDefault();
      run(() => onSubmit(values));
    }}><h3>{title}</h3><fieldset disabled={busy}><div className="nd-form-grid">{fields.map(f => {
            const val = values[f.name] ?? '';
            return <div className={f.wide ? 'nd-staff-wide' : ''} key={f.name}>{f.type === 'checkbox' ? <label className="nd-staff-check"><input type="checkbox" checked={Boolean(val)} onChange={e => set(f.name, e.target.checked)} />{f.label}</label> : f.options ? <SelectField label={f.label} value={val} onChange={v => set(f.name, v)} options={f.options} empty={f.empty} required={f.required} /> : f.type === 'textarea' ? <Field label={f.label} required={f.required}><textarea rows={4} value={val} required={f.required} maxLength={f.maxLength} onChange={e => set(f.name, e.target.value)} /></Field> : f.type === 'password' ? <PasswordField label={f.label} required={f.required} autoComplete="new-password" value={val} onChange={e => set(f.name, e.target.value)} /> : <Field label={f.label} required={f.required} type={f.type || 'text'} maxLength={f.maxLength} minLength={f.minLength} step={f.step} value={val} onChange={e => set(f.name, e.target.value)} />}</div>;
          })}</div><div className="nd-actions"><button className="nd-button" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>{onCancel && <button type="button" className="nd-button nd-button--outline" onClick={onCancel}>Cancel</button>}</div></fieldset></form>}</ActionBox>;
}
// Filter keys are supplied per backend validator. Each panel owns its page and resets on filter changes.
export function Listing({
  title,
  description,
  loader,
  recordKey,
  filters = [],
  renderRow,
  create,
  revision = 0,
  defaultFilters = {}
}) {
  const [page, setPage] = useState(1);
  const [values, setValues] = useState(defaultFilters);
  const resource = useRemote(useCallback(options => {
    void revision;
    return loader({
      page,
      limit: 10,
      ...values
    }, options);
  }, [loader, page, values, revision]));
  const rows = resource.data?.[recordKey];
  return <section className="nd-portal-panel"><div className="nd-panel-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div><div className="nd-actions">{create}<button className="nd-button nd-button--outline" onClick={resource.reload}>Refresh</button></div></div>{filters.length > 0 && <div className="nd-filter nd-staff-filters">{filters.map(f => f.options ? <SelectField key={f.name} label={f.label} value={values[f.name] || ''} onChange={v => {
        setPage(1);
        setValues(old => ({
          ...old,
          [f.name]: v
        }));
      }} options={f.options} empty="All" /> : <Field key={f.name} label={f.label} type={f.type || 'search'} maxLength={100} value={values[f.name] || ''} onChange={e => {
        setPage(1);
        setValues(old => ({
          ...old,
          [f.name]: e.target.value
        }));
      }} />)}</div>}<RemoteState resource={resource} empty={rows?.length === 0 && 'No matching records.'}><div className="nd-record-list">{rows?.map(row => renderRow(row))}</div></RemoteState><Pagination data={resource.data?.pagination} page={page} onPage={setPage} /></section>;
}
export function Detail({
  loader,
  id,
  children,
  onClose
}) {
  const resource = useRemote(useCallback(options => loader(id, options), [loader, id]));
  return <section className="nd-portal-panel nd-staff-detail"><div className="nd-panel-heading"><h2>Record #{id}</h2><div className="nd-actions"><button className="nd-button nd-button--outline" onClick={resource.reload}>Refresh details</button><button className="nd-button nd-button--outline" onClick={onClose}>Back to list</button></div></div><RemoteState resource={resource}>{resource.data && children(resource.data, resource.reload)}</RemoteState></section>;
}
export function Record({
  row,
  title,
  subtitle,
  status,
  onOpen,
  children
}) {
  return <article className="nd-record nd-record--stack"><div className="nd-record-meta"><span>#{row.id}</span>{status && <Status value={status} />}</div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}{children}{onOpen && <div><button className="nd-button nd-button--outline" onClick={() => onOpen(row.id)}>View details</button></div>}</article>;
}
export function EngineerPicker({
  initial = '',
  onSubmit,
  title = 'Assign engineer',
  onSaved,
  children
}) {
  const resource = useRemote(activeEngineers);
  const [id, setId] = useState(initial ? String(initial) : '');
  return <RemoteState resource={resource} empty={resource.data?.length === 0 && 'No active engineers. Create or activate an engineer first.'}><ActionBox onSaved={onSaved}>{({
        run,
        busy
      }) => <form className="nd-staff-form" onSubmit={e => {
        e.preventDefault();
        run(() => onSubmit(id));
      }}><fieldset disabled={busy}><SelectField required label="Engineering professional" value={id} onChange={setId} options={(resource.data || []).map(e => ({
            value: String(e.id),
            label: `${e.full_name} — ${e.designation || e.discipline} (#${e.id})`
          }))} empty="Select engineer" />{children}<button className="nd-button" disabled={busy || !id}>{busy ? 'Saving…' : title}</button></fieldset></form>}</ActionBox></RemoteState>;
}
export function AssignmentHistory({
  id
}) {
  const loader = useCallback((filters, options) => id ? staff.history(id, filters, options) : staff.ownHistory(filters, options), [id]);
  return <Listing title="Assignment history" loader={loader} recordKey="assignments" filters={[{
    name: 'decision',
    label: 'Decision',
    options: ['pending', 'accepted', 'rejected']
  }]} renderRow={row => <Record key={row.id} row={row} title={`Appointment #${row.appointment_id}`} status={row.decision} subtitle={`${nepalTime(row.starts_at)} – ${nepalTime(row.ends_at)} NPT`}><Info items={[["Engineer ID", row.engineer_id], ["Assigned", nepalTime(row.assigned_at)], ["Decided", row.decided_at ? nepalTime(row.decided_at) : null], ["Ended", row.ended_at ? nepalTime(row.ended_at) : null], ["Rejection reason", row.rejection_reason], ...(id ? [["Assigned by", row.assigned_by], ["Decision by", row.decision_by]] : [])]} /></Record>} />;
}
export function AccountPanel() {
  const {
    updateUser
  } = useAuth();
  const resource = useRemote(business.profile);
  return <section className="nd-portal-panel"><h2>Account details</h2><RemoteState resource={resource}>{resource.data && <><Info items={[["Email", resource.data.user.email], ["Role", resource.data.user.role]]} /><Editor title="Edit contact details" initial={{
          full_name: resource.data.user.full_name,
          phone: resource.data.user.phone || ''
        }} fields={[{
          name: 'full_name',
          label: 'Full name',
          required: true,
          maxLength: 100
        }, {
          name: 'phone',
          label: 'Phone',
          type: 'tel',
          maxLength: 20
        }]} onSubmit={v => business.updateProfile({
          full_name: v.full_name.trim(),
          phone: v.phone.trim() || null
        })} onSaved={data => updateUser(data.user)} /><Link className="nd-button nd-button--outline" to="/change-password">Change password</Link></>}</RemoteState></section>;
}
