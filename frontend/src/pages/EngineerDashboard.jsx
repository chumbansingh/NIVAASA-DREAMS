import { useState } from 'react';
import { staff, appointmentActions } from '../services/staffApi.js';
import { nepalTime, appointmentLabel } from '../services/businessApi.js';
import { useRemote } from '../hooks/useRemote.js';
import { RemoteState, Field, Status } from '../components/BusinessUI.jsx';
import { Workspace, Listing, Record, Detail, ActionBox, AssignmentHistory, Info, AccountPanel } from '../components/StaffUI.jsx';
import NotificationPanel from '../components/NotificationPanel.jsx';
const tabs = [['assigned', 'Assigned appointments'], ['history', 'Assignment history'], ['professional', 'Professional profile'], ['notifications', 'Notifications'], ['account', 'Account details']];
function Decision({
  row,
  onSaved
}) {
  const [reason, setReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const actions = appointmentActions(row);
  return <ActionBox onSaved={onSaved}>{({
      run,
      busy
    }) => <div className="nd-staff-form"><div className="nd-actions">{actions.accept && <button className="nd-button" disabled={busy} onClick={() => run(() => staff.decide(row.id, row.assignment_id, 'accept'), 'Appointment accepted.')}>Accept appointment</button>}{actions.reject && <button className="nd-button nd-button--outline" disabled={busy} onClick={() => setRejecting(v => !v)}>Reject request</button>}{actions.complete && <button className="nd-button" disabled={busy} onClick={() => run(() => staff.decide(row.id, row.assignment_id, 'complete'), 'Appointment completed.')}>Complete meeting</button>}</div>{row.status === 'confirmed' && !actions.complete && <p>Completion becomes available after the scheduled end time. Refresh details when the meeting ends.</p>}{rejecting && actions.reject && <form onSubmit={e => {
        e.preventDefault();
        run(() => staff.decide(row.id, row.assignment_id, 'reject', reason), 'Assignment rejected.');
      }}><Field label="Rejection reason" required><textarea required rows={3} maxLength={1000} value={reason} onChange={e => setReason(e.target.value)} /></Field><button className="nd-button nd-danger" disabled={busy || !reason.trim()}>Confirm rejection</button></form>}</div>}</ActionBox>;
}
function Assigned() {
  const [id, setId] = useState(null);
  const [revision, setRevision] = useState(0);
  return id ? <Detail key={id} id={id} loader={staff.assignedDetail} onClose={() => setId(null)}>{(row, reload) => <><div className="nd-panel-heading"><h3>{row.service_title || row.project_type || 'Consultation'}</h3><Status value={appointmentLabel(row)} /></div><Info items={[["Client", row.full_name], ["Consultation", `#${row.consultation_id}`], ["Starts (NPT)", nepalTime(row.starts_at)], ["Ends (NPT)", nepalTime(row.ends_at)], ["Location", row.project_location], ["Requirements", row.project_message], ...(row.client_email ? [["Client email", row.client_email]] : []), ...(row.client_phone ? [["Client phone", row.client_phone]] : [])]} /><Decision key={row.assignment_id} row={row} onSaved={data => {
        setRevision(v => v + 1);
        if (data.assignment_status === 'rejected') setId(null);else reload();
      }} /></>}</Detail> : <Listing title="Assigned appointments" description="Current assignments only. Declined and superseded assignments are in history. All dates are Nepal time." loader={staff.assigned} recordKey="appointments" revision={revision} filters={[{
    name: 'status',
    label: 'Meeting status',
    options: ['scheduled', 'confirmed', 'completed', 'cancelled']
  }, {
    name: 'assignment_status',
    label: 'Assignment',
    options: ['pending', 'accepted']
  }, {
    name: 'from',
    label: 'From',
    type: 'date'
  }, {
    name: 'to',
    label: 'To',
    type: 'date'
  }]} renderRow={row => <Record row={row} key={row.id} title={row.service_title || row.project_type || 'Consultation'} subtitle={`${nepalTime(row.starts_at)} – ${nepalTime(row.ends_at)} NPT`} status={appointmentLabel(row)} onOpen={setId}><p>{row.full_name}</p></Record>} />;
}
function Professional() {
  const resource = useRemote(staff.ownEngineer);
  return <section className="nd-portal-panel"><h2>Professional profile</h2><RemoteState resource={resource}>{resource.data && <Info items={[["Name", resource.data.engineer.full_name], ["Discipline", resource.data.engineer.discipline], ["Designation", resource.data.engineer.designation], ["Specialization", resource.data.engineer.specialization], ["Email", resource.data.engineer.email]]} />}</RemoteState><p>Professional qualifications are managed by your administrator.</p></section>;
}
export default function EngineerDashboard() {
  const [tab, setTab] = useState('assigned');
  return <Workspace role="Engineer" tabs={tabs} tab={tab} onTab={setTab}>{tab === 'assigned' ? <Assigned /> : tab === 'history' ? <AssignmentHistory /> : tab === 'professional' ? <Professional /> : tab === 'notifications' ? <NotificationPanel /> : <AccountPanel />}</Workspace>;
}
