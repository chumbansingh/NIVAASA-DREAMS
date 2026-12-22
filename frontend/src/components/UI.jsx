import { Link } from 'react-router-dom';

export function Arrow({ diagonal = false }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="19" height="19">{diagonal ? <path d="M6 18 18 6M8 6h10v10" /> : <path d="M4 12h15m-6-6 6 6-6 6" />}</svg>;
}

export function ActionLink({ to, children, variant = 'primary', diagonal = false }) {
  return <Link className={`nd-button nd-button--${variant}`} to={to}>{children}<Arrow diagonal={diagonal} /></Link>;
}

export function SectionHeading({ eyebrow, title, description }) {
  return <div className="nd-section-heading"><span className="nd-eyebrow">{eyebrow}</span><h2>{title}</h2>{description && <p>{description}</p>}</div>;
}

export function PageState({ title, description, loading = false, action }) {
  return <section className="nd-state nd-container" role={loading ? 'status' : undefined}>{loading && <span className="nd-spinner" aria-hidden="true" />}<h1>{title}</h1>{description && <p>{description}</p>}{action}</section>;
}