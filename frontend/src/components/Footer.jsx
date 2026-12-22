import { Link } from 'react-router-dom';
import { Arrow } from './UI.jsx';

export default function Footer() {
  return <footer className="nd-footer"><div className="nd-container">
    <div className="nd-footer-grid">
      <div className="nd-footer-brand"><img src="/brand/nivaasa-logo.webp" alt="Nivaasa Dreams" width="90" height="90" loading="lazy" decoding="async" /><p>Thoughtful design, practical engineering and a collaborative approach to every project.</p></div>
      <div><h2>Explore</h2><Link to="/about">About us</Link><Link to="/services">Services</Link><Link to="/projects">Projects</Link></div>
      <div><h2>Connect</h2><Link to="/contact">Contact our team</Link><Link to="/consultation">Request a consultation</Link><Link to="/login">Account sign in</Link></div>
      <div><h2>Start your project</h2><p>From your first idea to the next milestone, we are ready to discuss your requirements.</p><Link className="nd-footer-cta" to="/consultation">Let's talk <Arrow diagonal /></Link></div>
    </div>
    <div className="nd-footer-bottom"><span>© {new Date().getFullYear()} Nivaasa Dreams Private Limited.</span><button className="nd-text-button" onClick={() => window.scrollTo({ top: 0, behavior: 'auto' })}>Back to top ↑</button></div>
  </div></footer>;
}
