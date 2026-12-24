import { useEffect, useRef, useState } from 'react';
import { AuthContext } from './useAuth.js';
import { isValidUser } from './roleRoutes.js';
import api from '../services/api.js';
import { business } from '../services/businessApi.js';
import { security } from '../services/securityApi.js';

function readUser(data) {
  if (!isValidUser(data?.user)) throw new Error('Invalid account response.');
  return data.user;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState({ user: null, loading: true, error: '' });
  const version = useRef(0);
  const inFlight = useRef(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    // Remove credentials left by the old Bearer-token implementation.
    try { localStorage.removeItem('token'); localStorage.removeItem('user'); } catch { /* Storage may be disabled. */ }
    const controller = new AbortController();
    const current = ++version.current;
    async function verify() {
      try {
        const data = await api.get('/auth/me', { signal: controller.signal });
        if (!controller.signal.aborted && current === version.current) setSession({ user: readUser(data), loading: false, error: '' });
      } catch (error) {
        if (!controller.signal.aborted && current === version.current) setSession({ user: null, loading: false, error: error.status === 401 ? '' : error.message });
      }
    }
    verify();
    return () => controller.abort();
  }, [retry]);

  function refresh() {
    if (inFlight.current) return;
    setSession(previous => ({ ...previous, loading: true, error: '' }));
    setRetry(value => value + 1);
  }

  async function authenticate(path, body) {
    if (inFlight.current) throw new Error('An account request is already in progress.');
    inFlight.current = true;
    const current = ++version.current;
    try {
      const user = readUser(await api.post(path, body));
      if (version.current === current) setSession({ user, loading: false, error: '' });
      return user;
    } catch (error) {
      if (version.current === current) setSession(previous => ({ ...previous, loading: false }));
      throw error;
    } finally { inFlight.current = false; }
  }

  async function logout() {
    if (inFlight.current) throw new Error('An account request is already in progress.');
    inFlight.current = true;
    ++version.current;
    try {
      await api.post('/auth/logout');
      setSession({ user: null, loading: false, error: '' });
    } finally { inFlight.current = false; }
  }

  async function changePassword(data) {
    if (inFlight.current) throw new Error('An account request is already in progress.');
    inFlight.current = true;
    ++version.current;
    try {
      await security.changePassword(data);
      setSession({ user: null, loading: false, error: '' });
    } finally { inFlight.current = false; }
  }

  async function changeEmail(data) {
    if (inFlight.current) throw new Error('An account request is already in progress.');
    inFlight.current = true;
    ++version.current;
    try { await business.changeEmail(data); setSession({ user: null, loading: false, error: '' }); }
    finally { inFlight.current = false; }
  }
  function updateUser(user) {
    if (!isValidUser(user)) throw new Error("Invalid account response.");
    setSession(previous => previous.user?.id === user.id && previous.user.role === user.role ? { ...previous, user: { ...previous.user, ...user } } : previous);
  }

  return <AuthContext.Provider value={{ ...session, updateUser, changePassword, changeEmail, isAuthenticated: Boolean(session.user), refresh,
    login: (email, password) => authenticate('/auth/login', { email, password }),
    register: data => authenticate('/auth/register', data), logout }}>
    {children}
  </AuthContext.Provider>;
}
