import { useEffect, useRef, useState } from 'react';
import { THEME_KEY, THEME_QUERY, applyTheme, persistTheme, resolveTheme, savedTheme } from '../services/theme.js';

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => resolveTheme(window));
  const dark = theme === 'dark';
  const transientChoice = useRef(false);
  useEffect(() => {
    applyTheme(document, theme);
  }, [theme]);
  useEffect(() => {
    const media = window.matchMedia?.(THEME_QUERY);
    const update = event => {
      if (!transientChoice.current && !savedTheme(window)) setTheme(event.matches ? 'dark' : 'light');
    };
    const sync = event => {
      if (event.key === THEME_KEY || event.key === null) {
        transientChoice.current = false;
        setTheme(resolveTheme(window));
      }
    };
    media?.addEventListener?.('change', update);
    window.addEventListener('storage', sync);
    return () => {
      media?.removeEventListener?.('change', update);
      window.removeEventListener('storage', sync);
    };
  }, []);
  function toggle() {
    const next = dark ? 'light' : 'dark';
    transientChoice.current = !persistTheme(window, next);
    applyTheme(document, next);
    setTheme(next);
  }
  return <button className="nd-theme-toggle" type="button" aria-label="Dark mode" aria-pressed={dark} title={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle}>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" width="21" height="21">
      {dark ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M19.07 4.93l-1.42 1.42m-11.3 11.3-1.42 1.42" /></> : <path d="M20.7 14.5A9 9 0 0 1 9.5 3.3 9 9 0 1 0 20.7 14.5Z" />}
    </svg>
  </button>;
}
