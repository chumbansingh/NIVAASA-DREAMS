import test from 'node:test';
import assert from 'node:assert/strict';
import api, { ApiError, request } from '../src/services/api.js';
import { dashboardPath, isValidUser } from '../src/context/roleRoutes.js';

const envelope = (data, status = 200) => new Response(JSON.stringify({ success: true, message: 'OK', data }), { status, headers: { 'Content-Type': 'application/json' } });

test('session request includes cookie credentials and unwraps API data', async t => {
  const user = { id: 2, full_name: 'Engineer', role: 'engineer' };
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/auth/me');
    assert.equal(options.credentials, 'include');
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.Authorization, undefined);
    return envelope({ user });
  });
  assert.deepEqual(await api.get('/auth/me'), { user });
  assert.equal(fetch.mock.callCount(), 1);
});

test('login and registration send JSON and do not expect a token field', async t => {
  const user = { id: 3, full_name: 'Client', role: 'client' };
  const input = { full_name: user.full_name, email: 'client@example.com', password: 'test-only-password' };
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.method, 'POST');
    assert.equal(options.credentials, 'include');
    assert.equal(options.headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(options.body), url.endsWith('/register') ? input : { email: input.email, password: input.password });
    return envelope({ user }, url.endsWith('/register') ? 201 : 200);
  });
  assert.deepEqual(await api.post('/auth/register', input), { user });
  assert.deepEqual(await api.post('/auth/login', { email: input.email, password: input.password }), { user });
});

test('logout submits a bodyless cookie-authenticated POST', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/auth/logout');
    assert.equal(options.method, 'POST');
    assert.equal(options.credentials, 'include');
    assert.equal(options.body, undefined);
    assert.equal(options.headers['Content-Type'], undefined);
    return envelope(null);
  });
  assert.equal(await api.post('/auth/logout'), null);
});

test('API errors preserve status and field validation details', async t => {
  const errors = [{ field: 'email', message: 'Invalid email' }];
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ success: false, message: 'Validation failed', data: null, errors }), { status: 400 }));
  await assert.rejects(api.post('/auth/register', {}), error => error instanceof ApiError && error.status === 400 && error.message === 'Validation failed' && error.errors[0].field === 'email');
});

test('expired sessions remain 401, not successful guest responses', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ success: false, message: 'Authentication required', data: null }), { status: 401 }));
  await assert.rejects(api.get('/auth/me'), { status: 401, message: 'Authentication required' });
});

test('invalid JSON and missing response envelopes fail clearly', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('<html>Oops</html>', { status: 502 }));
  await assert.rejects(api.get('/health'), { status: 502, message: 'The server returned an invalid response.' });
  fetch.mock.mockImplementation(async () => new Response(JSON.stringify({ success: true }), { status: 200 }));
  await assert.rejects(api.get('/health'), ApiError);
});

test('network errors and caller cancellations remain distinguishable', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Network error'); });
  await assert.rejects(api.get('/health'), { status: 0, message: 'Cannot reach the server. Please try again.' });
  const abort = new AbortController();
  abort.abort();
  fetch.mock.mockImplementation(async (_url, options) => { if (options.signal.aborted) throw options.signal.reason; });
  await assert.rejects(api.get('/health', { signal: abort.signal }), { name: 'AbortError' });
});

test('external URLs are not accepted as API paths', async () => {
  await assert.rejects(request('https://example.org'), { message: 'Invalid API path' });
  await assert.rejects(request('//example.org'), { message: 'Invalid API path' });
});

test('role paths map only the three supported account roles', () => {
  assert.equal(dashboardPath('client'), '/profile');
  assert.equal(dashboardPath('engineer'), '/engineer/dashboard');
  assert.equal(dashboardPath('admin'), '/admin/dashboard');
  assert.equal(dashboardPath('unknown'), '/');
  for (const role of ['client','engineer','admin']) assert.equal(isValidUser({ id: 1, full_name: 'Example', role }), true);
  assert.equal(isValidUser({ id: 1, full_name: 'Example', role: 'superuser' }), false);
  assert.equal(isValidUser(null), false);
  assert.equal(isValidUser({ id: '1', full_name: 'Example', role: 'admin' }), false);
});