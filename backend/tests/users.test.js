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
const { default: bcrypt } = await import('bcrypt');

const prefix = `phase3a-${randomUUID()}`;
const password = 'Phase3A-test-only-password!';
const fixtures = [];
const origin = env.origins[0];

test('Phase 3A users: profiles, permissions, pagination and account status', async t => {
  let server;
  try {
    // This suite must be the only writer to the dedicated test database.
    const { rows } = await pool.query("SELECT COUNT(*)::integer AS total FROM users WHERE role = 'admin'");
    assert.equal(rows[0].total, 0, 'Test database must not contain pre-existing administrator accounts');
    const hash = await bcrypt.hash(password, 12);
    async function createUser(label, role) {
      const email = `${prefix}-${label}@example.com`;
      const { rows } = await pool.query(
        `INSERT INTO users (full_name, email, password_hash, phone, role)
         VALUES ($1, $2, $3, $4, $5) RETURNING id, email`,
        [`${prefix} ${label}`, email, hash, '9800000000', role],
      );
      fixtures.push(rows[0].id);
      return rows[0];
    }
    const client = await createUser('client', 'client');
    const other = await createUser('other', 'client');
    const adminA = await createUser('admin-a', 'admin');
    const adminB = await createUser('admin-b', 'admin');

    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    async function request(path, { method = 'GET', body, cookie } = {}) {
      const headers = { Origin: origin };
      if (cookie) headers.Cookie = cookie;
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const response = await fetch(`${base}${path}`, {
        method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
      return { response, body: await response.json() };
    }
    function expect(result, status) {
      assert.equal(result.response.status, status, JSON.stringify(result.body));
      assert.equal(result.body.success, status < 400);
      assert.ok(Object.hasOwn(result.body, 'data'));
      assert.equal(typeof result.body.message, 'string');
      assert.equal(JSON.stringify(result.body).includes('password_hash'), false);
      return result.body.data;
    }
    async function login(user) {
      const result = await request('/api/auth/login', {
        method: 'POST', body: { email: user.email, password },
      });
      expect(result, 200);
      return result.response.headers.get('set-cookie').split(';')[0];
    }
    const clientCookie = await login(client);
    const aCookie = await login(adminA);
    const bCookie = await login(adminB);
    function statusRequest(id, isActive, cookie) {
      return request(`/api/users/${id}/status`, {
        method: 'PATCH', cookie, body: { is_active: isActive },
      });
    }

    await t.test('authenticated own profile only, strict validation and nullable phone', async () => {
      expect(await request('/api/users/me'), 401);
      const own = expect(await request('/api/users/me', { cookie: clientCookie }), 200).user;
      assert.equal(own.id, client.id);
      assert.equal(own.role, 'client');
      expect(await request('/api/users', { cookie: clientCookie }), 403);
      expect(await request(`/api/users/${other.id}`, { cookie: clientCookie }), 403);
      expect(await statusRequest(other.id, false, clientCookie), 403);
      for (const body of [{}, { role: 'admin' }, { email: 'new@example.com' }, { full_name: '   ' }, { phone: '123' }, { is_active: false }]) {
        expect(await request('/api/users/me', { method: 'PATCH', cookie: clientCookie, body }), 400);
      }
      const changed = expect(await request('/api/users/me', {
        method: 'PATCH', cookie: clientCookie,
        body: { full_name: `  ${prefix} updated  `, phone: '+9779800000000' },
      }), 200).user;
      assert.equal(changed.full_name, `${prefix} updated`);
      assert.equal(changed.phone, '+9779800000000');
      assert.equal(changed.email, client.email);
      const cleared = expect(await request('/api/users/me', {
        method: 'PATCH', cookie: clientCookie, body: { phone: null },
      }), 200).user;
      assert.equal(cleared.phone, null);
      assert.equal(cleared.full_name, changed.full_name);
      assert.equal(expect(await request('/api/auth/me', { cookie: clientCookie }), 200).user.full_name, changed.full_name);
    });

    await t.test('admin list, deterministic pagination, literal search and filters', async () => {
      const search = encodeURIComponent(prefix.toUpperCase());
      const query = `/api/users?search=${search}&role=client&status=active&limit=1`;
      const first = expect(await request(`${query}&page=1`, { cookie: aCookie }), 200);
      const second = expect(await request(`${query}&page=2`, { cookie: aCookie }), 200);
      const third = expect(await request(`${query}&page=3`, { cookie: aCookie }), 200);
      assert.deepEqual(first.pagination, { page: 1, limit: 1, total: 2, total_pages: 2 });
      assert.equal(first.users.length, 1);
      assert.equal(second.users.length, 1);
      assert.notEqual(first.users[0].id, second.users[0].id);
      assert.equal(third.users.length, 0);
      assert.equal(third.pagination.total, 2);
      assert.equal(expect(await request(`/api/users?search=${search}&role=admin`, { cookie: aCookie }), 200).pagination.total, 2);
      const literal = expect(await request(`/api/users?search=${encodeURIComponent(prefix + "%' OR 1=1 --")}`, { cookie: aCookie }), 200);
      assert.equal(literal.pagination.total, 0);
      for (const query of ['page=0', 'limit=101', 'role=owner', 'status=unknown', 'page=1&page=2', 'unknown=1']) {
        expect(await request(`/api/users?${query}`, { cookie: aCookie }), 400);
      }
      const user = expect(await request(`/api/users/${other.id}`, { cookie: aCookie }), 200).user;
      assert.equal(user.id, other.id);
      expect(await request('/api/users/0', { cookie: aCookie }), 400);
      const { rows } = await pool.query('SELECT id FROM users WHERE id = $1', [2147483647]);
      assert.equal(rows.length, 0, 'Reserved test lookup ID is already in use');
      expect(await request('/api/users/2147483647', { cookie: aCookie }), 404);
    });

    await t.test('deactivation denies login and existing sessions; reactivation works', async () => {
      expect(await request(`/api/users/${client.id}/status`, {
        method: 'PATCH', cookie: aCookie, body: { is_active: 'false' },
      }), 400);
      expect(await request(`/api/users/${client.id}/status`, {
        method: 'PATCH', cookie: aCookie, body: { is_active: false, role: 'admin' },
      }), 400);
      assert.equal(expect(await statusRequest(client.id, false, aCookie), 200).user.is_active, false);
      assert.equal(expect(await statusRequest(client.id, false, aCookie), 200).user.is_active, false);
      expect(await request('/api/users/me', { cookie: clientCookie }), 401);
      expect(await request('/api/auth/me', { cookie: clientCookie }), 401);
      expect(await request('/api/auth/login', { method: 'POST', body: { email: client.email, password } }), 401);
      const inactive = expect(await request(`/api/users?search=${prefix}&status=inactive`, { cookie: aCookie }), 200);
      assert.equal(inactive.pagination.total, 1);
      assert.equal(inactive.users[0].id, client.id);
      assert.equal(expect(await statusRequest(client.id, true, aCookie), 200).user.is_active, true);
      // Reactivation must not revive the previous credential version.
      expect(await request('/api/auth/me', { cookie: clientCookie }), 401);
      const freshCookie = await login(client);
      expect(await request('/api/users/me', { cookie: freshCookie }), 200);
    });

    await t.test('simultaneous admin deactivations cannot remove every active admin', async () => {
      const results = await Promise.all([
        statusRequest(adminA.id, false, aCookie),
        statusRequest(adminB.id, false, bCookie),
      ]);
      assert.deepEqual(results.map(r => r.response.status).sort(), [200, 409]);
      const winner = results[0].response.status === 200 ? adminA : adminB;
      const remaining = winner.id === adminA.id ? adminB : adminA;
      const remainingCookie = remaining.id === adminA.id ? aCookie : bCookie;
      const { rows } = await pool.query("SELECT id FROM users WHERE role = 'admin' AND is_active = TRUE");
      assert.deepEqual(rows.map(row => row.id), [remaining.id]);
      expect(await statusRequest(remaining.id, false, remainingCookie), 409);
      expect(await statusRequest(winner.id, true, remainingCookie), 200);
    });
  } finally {
    try {
      if (fixtures.length) await pool.query('DELETE FROM users WHERE id = ANY($1::integer[])', [fixtures]);
    } finally {
      if (server) await new Promise(resolve => server.close(resolve));
      await pool.end();
    }
  }
});
