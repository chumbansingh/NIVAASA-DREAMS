import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { dashboardPath } from '../context/roleRoutes.js';
import { Arrow } from './UI.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const links = [['Home','/'], ['About','/about'], ['Services','/services'], ['Projects','/projects'], ['Contact','/contact']];

function MenuIcon({ open }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">{open ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}</svg>;
}

export default function Navbar() {
  const header = useRef(null);
  const navigation = useRef(null);
  const menuToggle = useRef(null);
  const accountMenu = useRef(null);
  const accountToggle = useRef(null);
  const [menu, setMenu] = useState({ key: '', open: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading, logout } = useAuth();
  const open = menu.key === location.key && menu.open;
  const close = () => {
    setMenu({ key: location.key, open: false });
    accountMenu.current?.removeAttribute('open');
  };
  useEffect(() => {
    function dismiss(event) {
      const disclosure = accountMenu.current;
      if (disclosure?.open && !disclosure.contains(event.target)) disclosure.open = false;
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    navigation.current?.querySelector('a')?.focus({ preventScroll: true });
    const dismiss = event => {
      if (!header.current?.contains(event.target)) setMenu({ key: location.key, open: false });
    };
    const desktop = window.matchMedia('(min-width: 1181px)');
    const resize = event => {
      if (event.matches) setMenu({ key: location.key, open: false });
    };
    document.addEventListener('pointerdown', dismiss);
    desktop.addEventListener?.('change', resize);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      desktop.removeEventListener?.('change', resize);
    };
  }, [open, location.key]);
  async function signOut() {
    if (busy || !window.confirm('Sign out on all devices?')) return;
    setBusy(true); setError('');
    try { await logout(); close(); navigate('/', { replace: true }); }
    catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  function handleEscape(event) {
    if (event.key !== 'Escape') return;
    if (accountMenu.current?.open) {
      event.preventDefault();
      accountMenu.current.open = false;
      accountToggle.current?.focus();
    } else if (open) {
      event.preventDefault(); close(); menuToggle.current?.focus();
    }
  }
  const workspace = user?.password_change_required ? '/change-password' : dashboardPath(user?.role);
  const consultationTarget = user?.password_change_required ? '/change-password' : user?.role === 'engineer' ? workspace : '/consultation';
  const consultationLabel = user?.password_change_required ? 'Set password' : user?.role === 'engineer' ? 'Workspace' : 'Consult us';
  return <header ref={header} className="nd-header" onKeyDown={handleEscape} onBlur={event => { if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close(); }}>
    <div className="nd-nav nd-container">
      <Link className="nd-brand" to="/" onClick={close} aria-label="Nivaasa Dreams home">
        <img className="nd-brand-logo nd-brand-logo--light" src="/brand/nav-logo-light.webp" alt="" width="480" height="144" />
        <img className="nd-brand-logo nd-brand-logo--dark" src="/brand/nav-logo-dark.webp" alt="" width="480" height="144" />
      </Link>
      <nav ref={navigation} id="nd-navigation" aria-label="Main navigation" className={`nd-nav-links${open ? ' is-open' : ''}`}>
        <div className="nd-nav-primary">
          {links.map(([name, path]) => <NavLink end={path === '/'} key={path} to={path} onClick={close}>{name}</NavLink>)}
        </div>
        <div className="nd-nav-actions">
          {loading ? <span className="nd-nav-status" role="status">Checking session…</span> : user ?
            <details className="nd-account-menu" ref={accountMenu} key={location.key}>
              <summary ref={accountToggle} className="nd-account-trigger">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.5" /><path d="M5 20v-2a7 7 0 0 1 14 0v2" /></svg>
                Account
                <svg className="nd-account-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
              </summary>
              <div className="nd-account-panel">
                <div className="nd-account-caption"><strong>{user.full_name}</strong><span>{user.role} account</span></div>
                <Link to={workspace} onClick={close}>My workspace</Link>
                {!user.password_change_required && <Link to="/account/profile" onClick={close}>My profile</Link>}
                <button type="button" className="nd-text-button" onClick={signOut} disabled={busy}>{busy ? 'Signing out…' : 'Sign out'}</button>
              </div>
            </details> : <Link className="nd-nav-signin" to="/login" onClick={close}>Sign in</Link>}
          <Link className="nd-button nd-button--primary nd-nav-cta" to={consultationTarget} onClick={close}>{consultationLabel} <Arrow diagonal /></Link>
        </div>
      </nav>
      <div className="nd-nav-tools"><ThemeToggle /><button type="button" ref={menuToggle} className="nd-menu-toggle" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="nd-navigation" onClick={() => setMenu({ key: location.key, open: !open })}><MenuIcon open={open} /></button></div>
    </div>
    {error && <p role="alert" className="nd-nav-error nd-container">{error}</p>}
  </header>;
}
