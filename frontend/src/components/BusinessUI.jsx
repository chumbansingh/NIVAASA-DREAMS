import { useState } from 'react';
import { safeImage } from '../services/businessApi.js';
import { useAuth } from '../context/useAuth.js';
import { ActionLink } from './UI.jsx';

export function PageIntro({ eyebrow, title, description, children }) {
  return <header className="nd-inner-hero"><div className="nd-container"><span className="nd-eyebrow nd-eyebrow--light">{eyebrow}</span><h1>{title}</h1><p>{description}</p>{children}</div></header>;
}
export function RemoteState({ resource, empty, children }) {
  const { refresh } = useAuth();
  if (resource.loading) return <div className="nd-data-state" role="status"><span className="nd-spinner" /> Loading…</div>;
  if (resource.error) return <div className="nd-data-state" role="alert"><h3>{resource.error.status === 401 ? 'Session expired' : 'Unable to load records'}</h3><p>{resource.error.message}</p><button className="nd-button nd-button--outline" onClick={resource.error.status === 401 ? refresh : resource.reload}>{resource.error.status === 401 ? 'Check session' : 'Retry'}</button></div>;
  if (empty) return <div className="nd-data-state"><h3>No records to display</h3><p>{empty}</p></div>;
  return children;
}
export function Pagination({ data, page, onPage }) {
  if (!data || data.total_pages <= 1 && page === 1) return null;
  return <nav className="nd-pagination" aria-label="Pagination"><button className="nd-button nd-button--outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button><span>Page {page} of {Math.max(1, data.total_pages)} · {data.total} records</span><button className="nd-button nd-button--outline" disabled={page >= data.total_pages} onClick={() => onPage(page + 1)}>Next</button></nav>;
}
export function RecordImage({ src, alt, ...props }) {
  const [failed, setFailed] = useState(null);
  const image = safeImage(src);
  return image && failed !== image ? <img {...props} src={image} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(image)} /> : <div className="nd-image-empty" role="img" aria-label="Image unavailable"><span>ND</span><small>Image not available</small></div>;
}
export function Status({ value }) {
  return <span className={`nd-status nd-status--${['confirmed','completed','accepted','read'].includes(String(value).toLowerCase()) ? 'positive' : ['cancelled','rejected'].includes(String(value).toLowerCase()) ? 'negative' : 'neutral'}`}>{String(value || 'Not specified').replaceAll('_', ' ')}</span>;
}
export function Field({ label, name, required, children, ...props }) {
  return <label className="nd-field"><span>{label}{required ? ' *' : ''}</span>{children ?? <input name={name} required={required} {...props} />}</label>;
}
export function FormError({ error }) {
  const { refresh } = useAuth();
  if (!error) return null;
  return <div className="nd-business-error" role="alert"><strong>{error.message}</strong>{error.errors?.length > 0 && <ul>{error.errors.map((item, index) => <li key={index}>{item.field ? `${item.field.replaceAll('_', ' ')}: ` : ''}{item.message}</li>)}</ul>}{error.status === 401 && <p>Your session may have expired. <button type="button" className="nd-text-button" onClick={refresh}>Check session</button> before retrying.</p>}</div>;
}
export function Receipt({ type, id, onReset }) {
  return <div className="nd-receipt" role="status"><span className="nd-eyebrow">SUBMISSION RECEIVED</span><h2>Thank you for getting in touch.</h2><p>Your {type} has been submitted. Reference #{id}.</p>{type === 'consultation request' && <p>This is a request, not a confirmed appointment. Our team will review your requirements.</p>}<div className="nd-actions"><button className="nd-button nd-button--outline" onClick={onReset}>Submit another</button><ActionLink to="/">Return home</ActionLink></div></div>;
}