import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';

if (process.env.DB_NAME !== 'nivaasa_dreams_test') {
  throw new Error('Refusing to run: set DB_NAME=nivaasa_dreams_test explicitly');
}
process.env.NODE_ENV = 'test';

const { env } = await import('../config/env.js');
if (!['localhost', '127.0.0.1', '::1'].includes(env.DB_HOST)) {
  throw new Error('Refusing to run tests against a non-local database');
}
const { default: pool } = await import('../config/db.js');
const { default: app } = await import('../app.js');
const { default: jwt } = await import('jsonwebtoken');

const email = `ndtest+phase2-${randomUUID()}@gmail.com`;
const password = 'Phase2-test-only-password!';
const origin = env.origins[0];
const account = { full_name: 'Phase 2 test client', email, password };

// The test database must already have the Phase 1 schema.
test('Phase 2 authentication, permissions and API security', async t => {
  const server = app.listen(0, '127.0.0.1');
  let projectId;
  let serviceId;
  try {
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    async function request(path, { method = 'GET', body, cookie, requestOrigin = origin, raw } = {}) {
      const headers = {};
      if (requestOrigin) headers.Origin = requestOrigin;
      if (body !== undefined || raw !== undefined) headers['Content-Type'] = 'application/json';
      if (cookie) headers.Cookie = cookie;
      const response = await fetch(`${base}${path}`, {
        method, headers, ...(raw !== undefined ? { body: raw } : body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
      return { response, body: await response.json() };
    }
    function expect(result, status) {
      assert.equal(result.response.status, status, JSON.stringify(result.body));
      assert.equal(result.body.success, status < 400);
      assert.ok(Object.hasOwn(result.body, 'data'));
      assert.equal(typeof result.body.message, 'string');
    }

    await t.test('health, CORS, malformed JSON and unknown routes', async () => {
      const health = await request('/api/health');
      expect(health, 200);
      assert.equal(health.response.headers.get('access-control-allow-origin'), origin);
      assert.equal(health.response.headers.get('access-control-allow-credentials'), 'true');
      assert.equal(health.response.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(health.response.headers.get('x-powered-by'), null);
      expect(await request('/api/health', { requestOrigin: 'https://untrusted.example' }), 403);
      expect(await request('/api/auth/login', { method: 'POST', body: account, requestOrigin: null }), 403);
      expect(await request('/api/auth/login', { method: 'POST', raw: '{' }), 400);
      expect(await request('/api/missing'), 404);
      expect(await request('/api/auth/me'), 401);
    });

    let cookie;
    let userId;
    await t.test('validation, no role escalation and registration', async () => {
      expect(await request('/api/auth/register', { method: 'POST', body: { ...account, role: 'admin' } }), 400);
      expect(await request('/api/auth/register', { method: 'POST', body: { ...account, password: 'short' } }), 400);
      const typo = await request('/api/auth/register', { method: 'POST', body: { ...account, email: 'new-client@gmil.com' } });
      expect(typo, 400);
      assert.match(JSON.stringify(typo.body), /gmail\.com/);
      const created = await request('/api/auth/register', { method: 'POST', body: account });
      expect(created, 201);
      assert.equal(created.body.data.user.role, 'client');
      assert.ok(!Object.hasOwn(created.body.data, 'token'));
      assert.ok(!Object.hasOwn(created.body.data.user, 'password_hash'));
      const setCookie = created.response.headers.get('set-cookie');
      assert.match(setCookie, /HttpOnly/i);
      assert.match(setCookie, /SameSite=Lax/i);
      assert.match(setCookie, /Max-Age=\d+/i);
      cookie = setCookie.split(';')[0];
      userId = created.body.data.user.id;
      expect(await request('/api/auth/register', { method: 'POST', body: { ...account, email: email.toUpperCase() } }), 409);
    });

    await t.test('session verification and administrator protection', async () => {
      const me = await request('/api/auth/me', { cookie });
      expect(me, 200);
      assert.equal(me.body.data.user.id, userId);
      expect(await request('/api/services/admin/all', { cookie }), 403);
      expect(await request('/api/auth/me', { cookie: `${cookie}invalid` }), 401);
      const expired = jwt.sign({}, Buffer.from(env.JWT_SECRET, 'hex'), {
        algorithm: 'HS256', issuer: 'nivaasa-api', audience: 'nivaasa-web', subject: String(userId), expiresIn: -1,
      });
      expect(await request('/api/auth/me', { cookie: `nivaasa_session=${expired}` }), 401);
      await pool.query('UPDATE users SET role = $1 WHERE id = $2', ['admin', userId]);
      expect(await request('/api/services/admin/all', { cookie }), 200);
      expect(await request('/api/projects/admin/all', { cookie }), 200);
    });

    await t.test('legacy service and project endpoints preserve access restrictions', async () => {
      const service = await request('/api/services', { method: 'POST', cookie, body: { title: 'Phase 2 test service' } });
      expect(service, 201);
      serviceId = service.body.data.id;
      expect(await request(`/api/services/${serviceId}`), 200);
      expect(await request(`/api/services/${serviceId}`, { method: 'DELETE', cookie }), 200);
      expect(await request(`/api/services/${serviceId}`), 404);
      const project = await request('/api/projects', { method: 'POST', cookie, body: { title: 'Phase 2 test project', client_name: 'Private test name' } });
      expect(project, 201);
      projectId = project.body.data.id;
      expect(await request(`/api/projects/${projectId}`), 404);
      expect(await request(`/api/projects/${projectId}`, { method: 'PUT', cookie, body: { is_published: true } }), 200);
      const published = await request(`/api/projects/${projectId}`);
      expect(published, 200);
      assert.ok(!Object.hasOwn(published.body.data, 'client_name'));
      expect(await request('/api/projects/0'), 400);
    });

    await t.test('login, account deactivation and logout cookie clearing', async () => {
      expect(await request('/api/auth/login', { method: 'POST', body: { email, password: 'wrong' } }), 401);
      const login = await request('/api/auth/login', { method: 'POST', body: { email, password } });
      expect(login, 200);
      cookie = login.response.headers.get('set-cookie').split(';')[0];
      await pool.query('UPDATE users SET is_active = FALSE WHERE id = $1', [userId]);
      expect(await request('/api/auth/me', { cookie }), 401);
      expect(await request('/api/auth/login', { method: 'POST', body: { email, password } }), 401);
      await pool.query('UPDATE users SET is_active = TRUE WHERE id = $1', [userId]);
      const logout = await request('/api/auth/logout', { method: 'POST', cookie });
      expect(logout, 200);
      assert.match(logout.response.headers.get('set-cookie'), /nivaasa_session=;/);
      expect(await request('/api/auth/me'), 401);
      expect(await request('/api/auth/me', { cookie }), 401);
      // Replaying a logged-out cookie must not revoke a newer session.
      const fresh = await request('/api/auth/login', { method: 'POST', body: { email, password } });
      expect(fresh, 200);
      const freshCookie = fresh.response.headers.get('set-cookie').split(';')[0];
      expect(await request('/api/auth/logout', { method: 'POST', cookie }), 200);
      expect(await request('/api/auth/me', { cookie: freshCookie }), 200);
    });

    await t.test('login rate limiting', async () => {
      let blocked = false;
      for (let i = 0; i < 11; i++) {
        const response = await request('/api/auth/login', { method: 'POST', body: { email, password: 'incorrect' } });
        if (response.response.status === 429) {
          expect(response, 429);
          assert.ok(response.response.headers.get('retry-after'));
          blocked = true;
          break;
        }
        expect(response, 401);
      }
      assert.equal(blocked, true);
    });
  } finally {
    try {
      if (projectId) await pool.query('DELETE FROM projects WHERE id = $1', [projectId]);
      if (serviceId) await pool.query('DELETE FROM services WHERE id = $1', [serviceId]);
      await pool.query('DELETE FROM users WHERE email = $1', [email]);
    } finally {
      await new Promise(resolve => server.close(resolve));
      await pool.end();
    }
  }
});
