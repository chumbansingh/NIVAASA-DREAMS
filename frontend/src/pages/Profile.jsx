import { useCallback, useState, useRef } from 'react';
import { useAuth } from '../context/useAuth.js';
import { business, nepalTime, appointmentLabel } from '../services/businessApi.js';
import { useRemote } from '../hooks/useRemote.js';
import { RemoteState, Pagination, Status, Field, FormError } from '../components/BusinessUI.jsx';
import { ActionLink } from '../components/UI.jsx';
import NotificationPanel from '../components/NotificationPanel.jsx';
const filters = { consultations:['pending','reviewed','completed','cancelled'],appointments:['scheduled','confirmed','completed','cancelled'] };
function RecordPanel({ type }) {
  const [page,setPage] = useState(1);
  const [status,setStatus] = useState('');
  const resource = useRemote(useCallback(options=>business[type]({page,limit:10,status},options),[type,page,status]));
  const records=resource.data?.[type];
  return <section className="nd-portal-panel"><div className="nd-panel-heading"><div><h2>{type==='consultations'?'My consultation requests':'My appointments'}</h2><p>{type==='consultations'?'Track the progress of your requests.':'Meeting times are displayed in Nepal time (NPT).'}</p></div><button className="nd-button nd-button--outline" onClick={resource.reload}>Refresh</button></div><label className="nd-field nd-small-filter">Status<select value={status} onChange={e=>{setPage(1);setStatus(e.target.value);}}><option value="">All statuses</option>{filters[type].map(s=><option key={s}>{s}</option>)}</select></label><RemoteState resource={resource} empty={records?.length===0 && 'No records match this view.'}><div className="nd-record-list">{records?.map(row=><article className="nd-record nd-record--stack" key={row.id}><div className="nd-record-meta"><span>Reference #{row.id}</span><Status value={type==='appointments'?appointmentLabel(row):row.status}/></div><h3>{row.service_title || row.project_type || 'General consultation'}</h3>{type==='appointments'?<><p>Engineer: {row.engineer_name || 'Not assigned'}</p><p>{nepalTime(row.starts_at)} – {nepalTime(row.ends_at)}</p><small>Consultation #{row.consultation_id}</small>{row.assignment_status==='rejected' && <p>Our team will review the assignment and coordinate the next step.</p>}</>:<><p>{row.project_type || 'Project type not specified'}{row.location?` · ${row.location}`:''}</p><p>Preferred date: {row.preferred_date || 'Not specified'}</p><small>Submitted {nepalTime(row.created_at)}</small>{row.message && <details><summary>View your submitted requirements</summary><p className="nd-preserve">{row.message}</p></details>}</>}</article>)}</div></RemoteState><Pagination data={resource.data?.pagination} page={page} onPage={setPage}/></section>;
}
function AccountForm({ user, onSaved }) {
  const [name,setName]=useState(user.full_name);
  const [phone,setPhone]=useState(user.phone||'');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(null);
  const [saved,setSaved]=useState(false);
  const lock=useRef(false);
  async function submit(e){e.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setError(null);setSaved(false);try{const result=await business.updateProfile({full_name:name.trim(),phone:phone.trim()||null});setName(result.user.full_name);setPhone(result.user.phone||'');setSaved(true);onSaved(result.user);}catch(error){setError(error);}finally{lock.current=false;setBusy(false);}}
  return <form className="nd-business-form nd-account-form" onSubmit={submit}><h2>Account details</h2><p>Update your name and contact number.</p><FormError error={error}/>{saved&&<p role="status" className="nd-success-message">Profile saved.</p>}<Field label="Full name" required value={name} maxLength={100} onChange={e=>setName(e.target.value)}/><Field label="Registered email" value={user.email} type="email" readOnly/><Field label="Phone" type="tel" maxLength={20} minLength={7} value={phone} onChange={e=>setPhone(e.target.value)}/><button className="nd-button" disabled={busy}>{busy?'Saving…':'Save profile'}</button></form>;
}
function AccountPanel(){const {updateUser}=useAuth();const resource=useRemote(business.profile);return <RemoteState resource={resource}>{resource.data && <><AccountForm user={resource.data.user} onSaved={updateUser}/><ActionLink to="/change-password" variant="outline">Change password</ActionLink></>}</RemoteState>;}
const tabs=[['consultations','Consultations'],['appointments','Appointments'],['notifications','Notifications'],['account','Account details']];
export default function Profile(){
  const {user}=useAuth();const [tab,setTab]=useState('consultations');
  const consultations=useRemote(useCallback(options=>business.consultations({page:1,limit:1},options),[]));
  const appointments=useRemote(useCallback(options=>business.appointments({page:1,limit:1,status:'confirmed'},options),[]));
  const notifications=useRemote(useCallback(options=>business.notifications({page:1,limit:1},options),[]));
  function refreshAll(){consultations.reload();appointments.reload();notifications.reload();}
  return <main className="nd-business nd-portal"><section className="nd-inner-hero"><div className="nd-container"><span className="nd-eyebrow nd-eyebrow--light">CLIENT WORKSPACE</span><h1>Welcome, {user.full_name}.</h1><p>Track your requests and stay connected with our engineering team.</p><div className="nd-actions"><ActionLink to="/consultation" variant="white">Request a consultation</ActionLink></div></div></section><section className="nd-container nd-section nd-portal-content"><div className="nd-stat-grid">{[['Total requests',consultations,consultations.data?.pagination.total],['Confirmed appointments',appointments,appointments.data?.pagination.total],['Unread notifications',notifications,notifications.data?.unread_count]].map(([label,r,count])=><div key={label}><span>{label}</span><strong>{r.loading?'…':r.error?'—':count}</strong>{r.error&&<button className="nd-text-button" onClick={r.reload}>Retry</button>}</div>)}</div><div className="nd-portal-layout"><nav className="nd-portal-nav" aria-label="Client workspace">{tabs.map(([id,label])=><button key={id} className={tab===id?'is-active':''} aria-current={tab===id?'page':undefined} onClick={()=>{setTab(id);refreshAll();}}>{label}{id==='notifications' && notifications.data?.unread_count>0 && <span>{notifications.data.unread_count}</span>}</button>)}</nav><div className="nd-portal-main">{tab==='consultations'||tab==='appointments'?<RecordPanel key={tab} type={tab}/>:tab==='notifications'?<NotificationPanel onChange={notifications.reload}/>:<AccountPanel/>}</div></div></section></main>;
}
