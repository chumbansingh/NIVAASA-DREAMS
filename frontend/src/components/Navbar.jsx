import { useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { dashboardPath } from '../context/roleRoutes.js';
import { Arrow } from './UI.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const links = [['Home','/'], ['About','/about'], ['Services','/services'], ['Projects','/projects'], ['Contact','/contact']];

export default function Navbar() {
  const menuToggle = useRef(null);
  const [menu, setMenu] = useState({ key: '', open: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading, logout } = useAuth();
  const open = menu.key === location.key && menu.open;
  const close = () => setMenu({ key: location.key, open: false });
  async function signOut() {
    if (!window.confirm('Sign out on all devices?')) return;
    setBusy(true); setError('');
    try { await logout(); close(); navigate('/', { replace: true }); }
    catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  return <header className="nd-header" onKeyDown={event => { if (event.key === 'Escape' && open) { event.preventDefault(); close(); menuToggle.current?.focus(); } }}>
    <div className="nd-nav nd-container">
      <Link className="nd-brand" to="/" onClick={close} aria-label="Nivaasa Dreams home"><img src="/brand/nivaasa-logo.webp" alt="Nivaasa Dreams" width="76" height="76" /><span>Architecture<br />&amp; engineering</span></Link>
      <div className="nd-nav-tools"><ThemeToggle /><button type="button" ref={menuToggle} className="nd-menu-toggle" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="nd-navigation" onClick={() => setMenu({ key: location.key, open: !open })}>{open ? 'Close ×' : 'Menu ☰'}</button></div>
      <nav id="nd-navigation" aria-label="Main navigation" className={`nd-nav-links${open ? ' is-open' : ''}`}>
        {links.map(([name, path]) => <NavLink end={path === '/'} key={path} to={path} onClick={close}>{name}</NavLink>)}
        <div className="nd-nav-actions">
          {loading ? <span className="nd-nav-status">Checking session…</span> : user ? <><Link to={user.password_change_required ? '/change-password' : dashboardPath(user.role)} onClick={close}>My workspace</Link>{!user.password_change_required && <Link to="/account/profile" onClick={close}>My profile</Link>}<button className="nd-text-button" onClick={signOut} disabled={busy}>{busy ? 'Signing out…' : 'Sign out'}</button></> : <Link to="/login" onClick={close}>Sign in</Link>}
          <Link className="nd-button nd-button--primary" to="/consultation" onClick={close}>Consult us <Arrow diagonal /></Link>
        </div>
      </nav>
    </div>
    {error && <p role="alert" className="nd-nav-error nd-container">{error}</p>}
  </header>;
}
