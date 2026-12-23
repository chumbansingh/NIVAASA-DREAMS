import AccountRecovery from '../components/AccountRecovery.jsx';
import { useState } from 'react';
import { staff, activeEngineers, servicePayload, projectPayload, engineerPayload, professionalPayload, appointmentPayload, slotPayload, nepalInput, appointmentActions } from '../services/staffApi.js';
import { nepalTime, appointmentLabel } from '../services/businessApi.js';
import { useRemote } from '../hooks/useRemote.js';
import { useAuth } from '../context/useAuth.js';
import { RemoteState, Status } from '../components/BusinessUI.jsx';
import { Workspace, Listing, Record, Detail, ActionBox, Editor, Info, AccountPanel, AssignmentHistory, EngineerPicker } from '../components/StaffUI.jsx';
import NotificationPanel from '../components/NotificationPanel.jsx';
const tabs = [['overview', 'Overview'], ['users', 'Users'], ['engineers', 'Engineering team'], ['services', 'Services'], ['projects', 'Projects'], ['consultations', 'Consultations'], ['appointments', 'Appointments'], ['messages', 'Contact inbox'], ['activity', 'Activity logs'], ['notifications', 'Notifications'], ['account', 'Account details']];
const search = {
  name: 'search',
  label: 'Search'
};
const filter = (name, label, options) => ({
  name,
  label,
  options
});
const accountFilters = [search, filter('status', 'Account status', ['active', 'inactive'])];
const meetingFilters = [filter('status', 'Meeting status', ['scheduled', 'confirmed', 'completed', 'cancelled']), filter('assignment_status', 'Assignment', ['unassigned', 'pending', 'accepted', 'rejected']), {
  name: 'consultation_id',
  label: 'Consultation ID',
  type: 'number'
}, {
  name: 'engineer_id',
  label: 'Engineer ID',
  type: 'number'
}, {
  name: 'from',
  label: 'From',
  type: 'date'
}, {
  name: 'to',
  label: 'To',
  type: 'date'
}];
const field = (name, label, maxLength, extra = {}) => ({
  name,
  label,
  maxLength,
  ...extra
});
const professionalFields = [field('discipline', 'Discipline', 100, {
  required: true
}), field('designation', 'Designation', 100), field('specialization', 'Specialization', 150, {
  wide: true
})];
const serviceFields = [field('title', 'Service title', 150, {
  required: true
}), field('icon', 'Icon name (optional)', 100), field('description', 'Description', 10000, {
  type: 'textarea',
  wide: true
}), field('image_url', 'Image URL or /images/ path', 2048, {
  wide: true
}), field('is_active', 'Visible on public website', undefined, {
  type: 'checkbox',
  wide: true
})];
const projectFields = [field('title', 'Project title', 150, {
  required: true
}), field('category', 'Category', 100), field('location', 'Location', 150), field('client_name', 'Client name (private)', 100), field('status', 'Project status', undefined, {
  options: ['upcoming', 'ongoing', 'completed'],
  required: true
}), field('start_date', 'Start date', undefined, {
  type: 'date'
}), field('completion_date', 'Completion date', undefined, {
  type: 'date'
}), field('description', 'Description', 20000, {
  type: 'textarea',
  wide: true
}), field('cover_image', 'Cover image URL', 2048, {
  wide: true
}), field('images', 'Gallery URLs (one per line, max 20)', 40980, {
  type: 'textarea',
  wide: true
}), field('is_published', 'Publish on public website', undefined, {
  type: 'checkbox',
  wide: true
})];
const slotFields = [field('starts_at', 'Start date and time (NPT)', undefined, {
  type: 'datetime-local',
  step: '1',
  required: true
}), field('ends_at', 'End date and time (NPT)', undefined, {
  type: 'datetime-local',
  step: '1',
  required: true
}), field('notes', 'Internal notes (admin only)', 5000, {
  type: 'textarea',
  wide: true
})];
function Overview({
  onTab
}) {
  const resource = useRemote(staff.dashboard);
  return <section className="nd-portal-panel"><div className="nd-panel-heading"><div><h2>Operations overview</h2><p>Live statistics from the company database.</p></div><button className="nd-button nd-button--outline" onClick={resource.reload}>Refresh</button></div><RemoteState resource={resource}>{resource.data && <><p className="nd-staff-muted">Snapshot: {nepalTime(resource.data.generated_at)} NPT</p><div className="nd-staff-kpis">{[['Clients', 'users', 'clients', 'users'], ['Active engineers', 'users', 'active_engineers', 'engineers'], ['Pending consultations', 'consultations', 'pending', 'consultations'], ['Awaiting assignment', 'appointments', 'awaiting_assignment', 'appointments'], ['Awaiting engineer', 'appointments', 'awaiting_engineer', 'appointments'], ["Today's appointments", 'appointments', 'today', 'appointments'], ['Published projects', 'projects', 'published', 'projects'], ['Unread messages', 'messages', 'unread', 'messages'], ['Active services', 'services', 'active', 'services']].map(([label, group, key, tab]) => <button className="nd-staff-kpi" key={label} onClick={() => onTab(tab)}><span>{label}</span><strong>{resource.data.summary?.[group]?.[key] ?? '—'}</strong><small>View records →</small></button>)}</div><div className="nd-staff-overview"><section><h3>Recent consultations</h3>{resource.data.recent_consultations.length ? resource.data.recent_consultations.map(r => <Record key={r.id} row={r} title={r.full_name} subtitle={r.service_title || r.project_type || 'General consultation'} status={r.status} />) : <p>No consultation requests.</p>}<button className="nd-text-button" onClick={() => onTab('consultations')}>Manage consultations →</button></section><section><h3>Upcoming appointments</h3>{resource.data.upcoming_appointments.length ? resource.data.upcoming_appointments.map(r => <Record key={r.id} row={r} title={r.full_name} subtitle={`${nepalTime(r.starts_at)} NPT`} status={appointmentLabel(r)}><p>{r.engineer_name || 'Unassigned'}</p></Record>) : <p>No upcoming appointments.</p>}<button className="nd-text-button" onClick={() => onTab('appointments')}>Manage appointments →</button></section><section><h3>Recent messages</h3>{resource.data.recent_messages.length ? resource.data.recent_messages.map(r => <Record key={r.id} row={r} title={r.subject || 'Contact enquiry'} subtitle={r.name} status={r.is_read ? 'read' : 'unread'} />) : <p>No contact messages.</p>}<button className="nd-text-button" onClick={() => onTab('messages')}>Open inbox →</button></section></div></>}</RemoteState></section>;
}
function AccountStatus({
  row,
  onSaved
}) {
  const {
    user
  } = useAuth();
  return row.id === user.id ? <p>Your own administrator account cannot be disabled from this interface.</p> : <ActionBox onSaved={onSaved}>{({
      run,
      busy
    }) => <button className={`nd-button ${row.is_active ? 'nd-danger' : 'nd-button--outline'}`} disabled={busy} onClick={() => {
      if (window.confirm(`${row.is_active ? 'Deactivate' : 'Activate'} account #${row.id}?`)) run(() => staff.userStatus(row.id, !row.is_active));
    }}>{row.is_active ? 'Deactivate account' : 'Activate account'}</button>}</ActionBox>;
}
function Users() {
  const [id, setId] = useState(null);
  return id ? <Detail id={id} loader={staff.user} onClose={() => setId(null)}>{({
      user: row
    }, reload) => <><h3>{row.full_name}</h3><Info items={[["Email", row.email], ["Phone", row.phone], ["Role", row.role], ["Status", row.is_active ? 'Active' : 'Inactive'], ["Registered", nepalTime(row.created_at)]]} /><AccountStatus row={row} onSaved={reload} /><AccountRecovery key={row.id} row={row}/></>}</Detail> : <Listing title="User accounts" loader={staff.users} recordKey="users" filters={[...accountFilters, filter('role', 'Role', ['client', 'engineer', 'admin'])]} renderRow={row => <Record key={row.id} row={row} title={row.full_name} subtitle={`${row.role} · ${row.email}`} status={row.is_active ? 'active' : 'inactive'} onOpen={setId} />} />;
}
function Engineers() {
  const [view, setView] = useState(null);
  if (view === 'new') return <section className="nd-portal-panel"><h2>New engineer account</h2><p>Set a unique initial strong password and deliver it directly to the verified staff member. It expires after 24 hours; the engineer must change it before using the workspace.</p><Editor title="Account and professional information" initial={{}} fields={[field('full_name', 'Full name', 100, {
      required: true
    }), field('email', 'Gmail address', 150, {
      required: true,
      type: 'email'
    }), field('password', 'Initial password', undefined, {
      required: true,
      type: 'password',
      minLength: 12
    }), field('phone', 'Phone (10 digits, optional)', 10, {
      type: 'tel'
    }), ...professionalFields]} onSubmit={v => staff.createEngineer(engineerPayload(v))} onSaved={() => setView(null)} onCancel={() => setView(null)} submitLabel="Create engineer" /></section>;
  if (view) return <Detail key={view} id={view} loader={staff.engineer} onClose={() => setView(null)}>{({
      engineer: row
    }, reload) => <><h3>{row.full_name}</h3><Info items={[["Email", row.email], ["Phone", row.phone], ["Status", row.is_active ? 'Active' : 'Inactive']]} /><Editor title="Professional profile" initial={row} fields={professionalFields} onSubmit={v => staff.updateEngineer(row.id, professionalPayload(v))} onSaved={reload} /><AccountStatus row={row} onSaved={reload} /><AccountRecovery key={row.id} row={row}/></>}</Detail>;
  return <Listing title="Engineering team" description="Create and manage professional accounts." loader={staff.engineers} recordKey="engineers" filters={accountFilters} create={<button className="nd-button" onClick={() => setView('new')}>Add engineer</button>} renderRow={row => <Record key={row.id} row={row} title={row.full_name} subtitle={`${row.discipline} · ${row.designation || 'Engineer'}`} status={row.is_active ? 'active' : 'inactive'} onOpen={setView} />} />;
}
const catalog = {
  services: {
    title: 'Services',
    singular: 'service',
    list: staff.services,
    detail: staff.service,
    create: staff.createService,
    update: staff.updateService,
    remove: staff.deleteService,
    fields: serviceFields,
    payload: servicePayload,
    initial: {
      is_active: true
    },
    filters: [search, filter('status', 'Visibility', ['active', 'inactive'])]
  },
  projects: {
    title: 'Projects',
    singular: 'project',
    list: staff.projects,
    detail: staff.project,
    create: staff.createProject,
    update: staff.updateProject,
    remove: staff.deleteProject,
    fields: projectFields,
    payload: projectPayload,
    initial: {
      status: 'ongoing',
      is_published: false
    },
    filters: [search, filter('status', 'Project status', ['upcoming', 'ongoing', 'completed']), filter('publication', 'Publication', ['published', 'draft']), {
      name: 'category',
      label: 'Category'
    }]
  }
};
function Catalog({
  type
}) {
  const [view, setView] = useState(null);
  const c = catalog[type];
  const project = type === 'projects';
  if (view === 'new') return <section className="nd-portal-panel"><h2>Create {c.singular}</h2><Editor title="New record" initial={c.initial} fields={c.fields} onSubmit={v => c.create(c.payload(v))} onSaved={() => setView(null)} onCancel={() => setView(null)} submitLabel={`Create ${c.singular}`} /></section>;
  if (view) return <Detail key={view} id={view} loader={c.detail} onClose={() => setView(null)}>{(row, reload) => <><h3>{row.title}</h3><Editor title={`Edit ${c.singular}`} initial={project ? {
        ...row,
        images: (row.images || []).join('\n')
      } : row} fields={c.fields} onSubmit={v => c.update(row.id, c.payload(v))} onSaved={reload} />{project && row.is_published ? <p>Unpublish this project before deleting it.</p> : !project && !row.is_active ? <p>This service is inactive. Edit visibility above to reactivate it.</p> : <ActionBox onSaved={() => project ? setView(null) : reload()}>{({
          run,
          busy
        }) => <button className="nd-button nd-danger" disabled={busy} onClick={() => {
          if (window.confirm(project ? `Permanently delete draft project #${row.id}?` : `Deactivate service #${row.id}?`)) run(() => c.remove(row.id));
        }}>{project ? 'Delete draft permanently' : 'Deactivate service'}</button>}</ActionBox>}</>}</Detail>;
  return <Listing title={c.title} description={project ? 'Manage drafts, published projects and image galleries.' : 'Manage the public service catalogue.'} loader={c.list} recordKey={type} filters={c.filters} create={<button className="nd-button" onClick={() => setView('new')}>Add {c.singular}</button>} renderRow={row => <Record key={row.id} row={row} title={row.title} subtitle={project ? `${row.category || 'Uncategorized'} · ${row.status}` : row.description?.slice(0, 160)} status={project ? row.is_published ? 'published' : 'draft' : row.is_active ? 'active' : 'inactive'} onOpen={setView} />} />;
}
function Schedule({
  consultationId,
  onSaved,
  onCancel
}) {
  const resource = useRemote(activeEngineers);
  return <RemoteState resource={resource} empty={resource.data?.length === 0 && 'No active engineers are available. Create an engineer account first.'}>{resource.data && <Editor title={`Schedule consultation #${consultationId}`} initial={{
      engineer_id: '',
      starts_at: '',
      ends_at: '',
      notes: ''
    }} fields={[field('engineer_id', 'Assign engineer', undefined, {
      required: true,
      empty: 'Select engineer',
      options: resource.data.map(r => ({
        value: String(r.id),
        label: `${r.full_name} — ${r.discipline} (#${r.id})`
      }))
    }), ...slotFields]} onSubmit={v => staff.createAppointment(appointmentPayload(v, consultationId))} onSaved={onSaved} onCancel={onCancel} submitLabel="Schedule and assign" />}</RemoteState>;
}
function ConsultationDetail({
  row,
  reload,
  onAppointments
}) {
  const [scheduling, setScheduling] = useState(false);
  return <><div className="nd-panel-heading"><h3>{row.service_title || row.project_type || 'Consultation request'}</h3><Status value={row.status} /></div><Info items={[["Client", row.full_name], ["Email", row.email], ["Phone", row.phone], ["Account", row.user_id ? `#${row.user_id}` : 'Guest'], ["Project type", row.project_type], ["Location", row.location], ["Budget", row.budget_range], ["Preferred date", row.preferred_date], ["Requirements", row.message], ["Submitted", nepalTime(row.created_at)]]} /><ActionBox onSaved={reload}>{({
        run,
        busy
      }) => <div className="nd-actions">{row.status === 'pending' && <button className="nd-button" disabled={busy} onClick={() => run(() => staff.consultationStatus(row.id, 'reviewed'))}>Mark reviewed</button>}{row.status === 'reviewed' && <button className="nd-button nd-button--outline" disabled={busy} onClick={() => run(() => staff.consultationStatus(row.id, 'completed'))}>Complete consultation</button>}{['pending', 'reviewed'].includes(row.status) && <button className="nd-button nd-danger" disabled={busy} onClick={() => {
          if (window.confirm(`Cancel consultation #${row.id}?`)) run(() => staff.consultationStatus(row.id, 'cancelled'));
        }}>Cancel consultation</button>}</div>}</ActionBox><div className="nd-actions"><button className="nd-button nd-button--outline" onClick={() => onAppointments(row.id)}>View associated appointments</button>{row.status === 'reviewed' && <button className="nd-button" onClick={() => setScheduling(v => !v)}>{scheduling ? 'Hide scheduling form' : 'Schedule appointment'}</button>}</div>{scheduling && row.status === 'reviewed' && <Schedule consultationId={row.id} onCancel={() => setScheduling(false)} onSaved={() => onAppointments(row.id)} />}</>;
}
function Consultations({
  onAppointments
}) {
  const [id, setId] = useState(null);
  return id ? <Detail key={id} id={id} loader={staff.consultation} onClose={() => setId(null)}>{(row, reload) => <ConsultationDetail row={row} reload={reload} onAppointments={onAppointments} />}</Detail> : <Listing title="Consultation requests" loader={staff.consultations} recordKey="consultations" filters={[search, filter('status', 'Status', ['pending', 'reviewed', 'completed', 'cancelled'])]} renderRow={row => <Record key={row.id} row={row} title={row.full_name} subtitle={`${row.service_title || row.project_type || 'General consultation'} · ${row.location || 'Location not specified'}`} status={row.status} onOpen={setId} />} />;
}
function AppointmentDetail({
  row,
  reload
}) {
  const [edit, setEdit] = useState('');
  const actions = appointmentActions(row);
  const changed = () => {
    setEdit('');
    reload();
  };
  return <><div className="nd-panel-heading"><h3>{row.service_title || row.project_type || 'Consultation meeting'}</h3><Status value={appointmentLabel(row)} /></div><Info items={[["Client", row.full_name], ["Consultation", `#${row.consultation_id}`], ["Engineer", row.engineer_name], ["Assignment ID", row.assignment_id], ["Starts (NPT)", nepalTime(row.starts_at)], ["Ends (NPT)", nepalTime(row.ends_at)], ["Internal notes", row.notes]]} />{actions.active && <><ActionBox onSaved={changed}>{({
          run,
          busy
        }) => <div className="nd-actions">{actions.confirm && <button className="nd-button" disabled={busy} onClick={() => {
            if (window.confirm('Confirm this appointment on behalf of the engineer? This decision will be audited.')) run(() => staff.updateAppointment(row.id, {
              status: 'confirmed'
            }));
          }}>Admin confirm</button>}{actions.adminComplete && <button className="nd-button" disabled={busy} onClick={() => run(() => staff.updateAppointment(row.id, {
            status: 'completed'
          }))}>Complete meeting</button>}<button className="nd-button nd-danger" disabled={busy} onClick={() => {
            if (window.confirm(`Cancel appointment #${row.id}?`)) run(() => staff.updateAppointment(row.id, {
              status: 'cancelled'
            }));
          }}>Cancel appointment</button></div>}</ActionBox><div className="nd-actions">{actions.reassign && <button className="nd-button nd-button--outline" onClick={() => setEdit(edit === 'assign' ? '' : 'assign')}>Assign / reassign</button>}<button className="nd-button nd-button--outline" onClick={() => setEdit(edit === 'time' ? '' : 'time')}>Reschedule</button><button className="nd-button nd-button--outline" onClick={() => setEdit(edit === 'notes' ? '' : 'notes')}>Edit internal notes</button></div>{edit === 'assign' && <EngineerPicker initial={row.engineer_id} onSubmit={id => staff.assign(row.id, id)} onSaved={changed} />}{edit === 'time' && <Editor title="Reschedule in Nepal time" initial={{
        starts_at: nepalInput(row.starts_at),
        ends_at: nepalInput(row.ends_at)
      }} fields={slotFields.slice(0, 2)} onSubmit={v => staff.updateAppointment(row.id, slotPayload(v))} onSaved={changed} onCancel={() => setEdit('')} />}{edit === 'notes' && <Editor title="Internal notes" initial={{
        notes: row.notes || ''
      }} fields={[slotFields[2]]} onSubmit={v => staff.updateAppointment(row.id, {
        notes: v.notes.trim() || null
      })} onSaved={changed} onCancel={() => setEdit('')} />}</>}<AssignmentHistory key={`${row.id}-${row.updated_at}`} id={row.id} /></>;
}
function Appointments({
  consultationId
}) {
  const [id, setId] = useState(null);
  return id ? <Detail key={id} id={id} loader={staff.appointment} onClose={() => setId(null)}>{(row, reload) => <AppointmentDetail row={row} reload={reload} />}</Detail> : <Listing title="Appointments" description="Manage bookings, engineer assignments and confirmation. To create a booking, open a reviewed consultation." loader={staff.appointments} recordKey="appointments" filters={meetingFilters} defaultFilters={consultationId ? {
    consultation_id: String(consultationId)
  } : {}} renderRow={row => <Record key={row.id} row={row} title={row.service_title || row.project_type || 'Consultation'} subtitle={`${nepalTime(row.starts_at)} – ${nepalTime(row.ends_at)} NPT`} status={appointmentLabel(row)} onOpen={setId}><p>{row.full_name} · {row.engineer_name || 'Unassigned'} · Consultation #{row.consultation_id}</p></Record>} />;
}
function Messages() {
  const [id, setId] = useState(null);
  return id ? <Detail id={id} loader={staff.message} onClose={() => setId(null)}>{(row, reload) => <><div className="nd-panel-heading"><h3>{row.subject || 'Contact enquiry'}</h3><Status value={row.is_read ? 'read' : 'unread'} /></div><Info items={[["Sender", row.name], ["Email", row.email], ["Phone", row.phone], ["Received", nepalTime(row.created_at)], ["Message", row.message]]} /><ActionBox onSaved={data => data.id === id && Object.hasOwn(data, 'is_read') ? reload() : setId(null)}>{({
          run,
          busy
        }) => <div className="nd-actions"><button className="nd-button" disabled={busy} onClick={() => run(() => staff.messageRead(row.id, !row.is_read))}>{row.is_read ? 'Mark unread' : 'Mark read'}</button><button className="nd-button nd-danger" disabled={busy} onClick={() => {
            if (window.confirm(`Permanently delete message #${row.id}?`)) run(() => staff.deleteMessage(row.id));
          }}>Delete message</button></div>}</ActionBox></>}</Detail> : <Listing title="Contact inbox" loader={staff.messages} recordKey="messages" filters={[search, filter('status', 'Read status', ['read', 'unread'])]} renderRow={row => <Record key={row.id} row={row} title={row.subject || 'Contact enquiry'} subtitle={`${row.name} · ${nepalTime(row.created_at)}`} status={row.is_read ? 'read' : 'unread'} onOpen={setId}><p>{row.preview}</p></Record>} />;
}
function Activity() {
  return <Listing title="Activity logs" description="Read-only business audit history. All dates are Nepal time." loader={staff.activity} recordKey="activities" filters={[filter('entity_type', 'Module', ['users', 'engineer_profiles', 'services', 'projects', 'consultations', 'appointments', 'appointment_assignments', 'messages']), filter('action', 'Action', ['created', 'updated', 'deleted', 'login']), {
    name: 'actor_id',
    label: 'Actor ID',
    type: 'number'
  }, {
    name: 'entity_id',
    label: 'Record ID',
    type: 'number'
  }]} renderRow={row => <Record key={row.id} row={row} title={`${row.entity_type.replaceAll('_', ' ')} #${row.entity_id} · ${row.action}`} subtitle={`${row.actor_role} ${row.actor_id ? `#${row.actor_id}` : ''} · ${nepalTime(row.created_at)}`}><p>Changed fields: {(row.changed_fields || []).join(', ') || '—'}</p><details><summary>Recorded state changes</summary><pre className="nd-audit-json">{JSON.stringify({
          previous: row.previous_state,
          current: row.current_state
        }, null, 2)}</pre></details></Record>} />;
}
export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  const [consultationId, setConsultationId] = useState(null);
  function changeTab(t) {
    setConsultationId(null);
    setTab(t);
  }
  function appointmentsFor(id) {
    setConsultationId(id);
    setTab('appointments');
  }
  return <Workspace role="Admin" tabs={tabs} tab={tab} onTab={changeTab}>{tab === 'overview' ? <Overview onTab={changeTab} /> : tab === 'users' ? <Users /> : tab === 'engineers' ? <Engineers /> : tab === 'services' || tab === 'projects' ? <Catalog key={tab} type={tab} /> : tab === 'consultations' ? <Consultations onAppointments={appointmentsFor} /> : tab === 'appointments' ? <Appointments key={consultationId || 'all'} consultationId={consultationId} /> : tab === 'messages' ? <Messages /> : tab === 'activity' ? <Activity /> : tab === 'notifications' ? <NotificationPanel /> : <AccountPanel />}</Workspace>;
}
