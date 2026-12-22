import { useCallback, useState } from 'react';
import { business } from '../services/businessApi.js';
import { useRemote } from '../hooks/useRemote.js';
import { PageIntro, RemoteState, RecordImage, Pagination } from '../components/BusinessUI.jsx';
import { ActionLink } from '../components/UI.jsx';
export default function Services() {
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const resource = useRemote(useCallback(options => business.services({ page, limit: 9, search }, options), [page, search]));
  return <main className="nd-business"><PageIntro eyebrow="OUR EXPERTISE" title="Engineering services for your next step." description="Explore the services currently offered by Nivaasa Dreams and discuss your requirements with our team." /><section className="nd-container nd-section"><form className="nd-filter" onSubmit={e=>{e.preventDefault();setPage(1);setSearch(draft.trim());}}><label className="nd-field">Search services<input value={draft} maxLength={100} onChange={e=>setDraft(e.target.value)} placeholder="Architecture, structural design…" /></label><button className="nd-button">Search</button><button type="button" className="nd-button nd-button--outline" onClick={()=>{setDraft('');setSearch('');setPage(1);}}>Clear</button></form><RemoteState resource={resource} empty={resource.data?.services.length === 0 && 'No matching active services have been listed yet.'}><div className="nd-catalog-grid">{resource.data?.services.map(service=><article className="nd-catalog-card" key={service.id}><RecordImage src={service.image_url} alt={service.title} /><div><span className="nd-eyebrow">SERVICE / {service.id}</span><h2>{service.title}</h2><p className="nd-preserve">{service.description || 'Contact us to learn more about this service.'}</p><ActionLink to={`/consultation?service_id=${service.id}`} variant="outline">Request consultation</ActionLink></div></article>)}</div></RemoteState><Pagination data={resource.data?.pagination} page={page} onPage={setPage} /></section></main>;
}