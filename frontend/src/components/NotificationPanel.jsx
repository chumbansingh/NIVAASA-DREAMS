import { useCallback, useState, useRef } from 'react';
import { business, nepalTime } from '../services/businessApi.js';
import { useRemote } from '../hooks/useRemote.js';
import { RemoteState, Pagination, FormError } from './BusinessUI.jsx';
export default function NotificationPanel({ onChange }) {
  const [page,setPage] = useState(1);
  const [status,setStatus] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(null);
  const lock = useRef(false);
  const resource = useRemote(useCallback(options=>business.notifications({page,limit:10,status},options),[page,status]));
  async function mutate(operation) {
    if(lock.current)return;lock.current=true;setBusy(true);setError(null);
    try {await operation();resource.reload();onChange?.();}
    catch(error){setError(error);}
    finally{lock.current=false;setBusy(false);}
  }
  return <section className="nd-portal-panel"><div className="nd-panel-heading"><div><h2>Notifications</h2><p>{resource.data ? `${resource.data.unread_count} unread notifications` : 'Your account updates'}</p></div><button className="nd-button nd-button--outline" disabled={busy || !resource.data?.unread_count} onClick={()=>mutate(business.notificationsReadAll)}>Mark all read</button></div><label className="nd-field nd-small-filter">Show<select value={status} onChange={e=>{setPage(1);setStatus(e.target.value);}}><option value="">All notifications</option><option value="unread">Unread</option><option value="read">Read</option></select></label><FormError error={error} /><RemoteState resource={resource} empty={resource.data?.notifications.length===0 && 'There are no notifications in this view.'}><div className="nd-record-list">{resource.data?.notifications.map(n=><article className={`nd-record ${n.read_at?'':'nd-unread'}`} key={n.id}><div><h3>{n.title}</h3><p>{n.message}</p><small>{nepalTime(n.created_at)} · Nepal time</small></div><button className="nd-button nd-button--outline" disabled={busy} onClick={()=>mutate(()=>business.notificationRead(n.id,!n.read_at))}>{n.read_at?'Mark unread':'Mark read'}</button></article>)}</div></RemoteState><Pagination data={resource.data?.pagination} page={page} onPage={setPage} /></section>;
}