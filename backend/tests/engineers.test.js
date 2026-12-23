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
const prefix = `phase3h-${randomUUID()}`;
const password = 'Phase3H-test-only-password!';
const engineerPassword = 'Phase5A-new-engineer-password!';
const root = '/api/engineers';

test('Phase 3H engineer onboarding, profiles and authorization', async t => {
  let server;
  try {
    const hash = await bcrypt.hash(password, 12);
    async function fixture(role) {
      const { rows: [user] } = await pool.query(
        `INSERT INTO users (full_name,email,password_hash,role) VALUES ($1,$2,$3,$4) RETURNING id,email`,
        [prefix, `ndtest+${prefix}-${role}@gmail.com`, hash, role],
      );
      return user;
    }
    const admin = await fixture('admin');
    const client = await fixture('client');
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    async function request(path, { method = 'GET', body, cookie } = {}) {
      const headers = { Origin: env.origins[0] };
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
      return result.body.data;
    }
    async function login(email, suppliedPassword = password) {
      const result = await request('/api/auth/login', { method: 'POST', body: { email, password: suppliedPassword } });
      const data = expect(result, 200);
      return { cookie: result.response.headers.get('set-cookie').split(';')[0], user: data.user };
    }
    const { cookie: adminCookie } = await login(admin.email);
    const { cookie: clientCookie } = await login(client.email);
    const input = { full_name: `${prefix} Engineer`, email: `ndtest+${prefix}-engineer@gmail.com`, password,
      phone: '9800000000', discipline: 'Civil Engineering', designation: 'Design Engineer', specialization: 'Structural Design' };
    const create = (body, cookie = adminCookie) => request(root, { method: 'POST', body, cookie });
    const patch = (id, body, cookie = adminCookie) => request(`${root}/${id}`, { method: 'PATCH', body, cookie });
    const accountStatus = (id, is_active) => request(`/api/users/${id}/status`, { method: 'PATCH', body: { is_active }, cookie: adminCookie });
    let engineer;
    let engineerCookie;
    let before;

    await t.test('public registration and clients cannot provision staff', async () => {
      expect(await request(root), 401);
      expect(await request(root, { method: 'POST', body: input }), 401);
      expect(await create(input, clientCookie), 403);
      expect(await request(root, { cookie: clientCookie }), 403);
      expect(await request(`${root}/me`, { cookie: clientCookie }), 403);
      expect(await request('/api/auth/register', { method: 'POST', body: {
        full_name: input.full_name, email: input.email, password, role: 'engineer',
      } }), 400);
      expect(await create({ ...input, role: 'admin' }), 400);
      expect(await create({ ...input, discipline: ' ' }), 400);
      expect(await create({ ...input, password: 'short' }), 400);
      expect(await create({ ...input, is_active: false }), 400);
      before = expect(await request('/api/admin/dashboard', { cookie: adminCookie }), 200).summary.users;
    });

    await t.test('admin creates account and profile atomically, same login works', async () => {
      const result = await create({ ...input, email: input.email.toUpperCase() });
      engineer = expect(result, 201).engineer;
      assert.equal(engineer.email, input.email);
      assert.equal(engineer.role, 'engineer');
      assert.equal(engineer.discipline, input.discipline);
      assert.equal(engineer.is_active, true);
      assert.equal(result.response.headers.get('set-cookie'), null);
      assert.ok(!('password_hash' in engineer) && !('password' in engineer));
      expect(await create(input), 409);
      expect(await create({ ...input, email: client.email }), 409);
      const { rows: [count] } = await pool.query('SELECT count(*)::integer AS n FROM engineer_profiles WHERE user_id = $1', [engineer.id]);
      assert.equal(count.n, 1);
      const { rows: [stored] } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [engineer.id]);
      assert.notEqual(stored.password_hash, password);
      assert.equal(await bcrypt.compare(password, stored.password_hash), true);
      const session = await login(engineer.email);
      engineerCookie = session.cookie;
      assert.equal(session.user.role, 'engineer');
      assert.equal(expect(await request('/api/auth/me', { cookie: engineerCookie }), 200).user.role, 'engineer');
      assert.equal(session.user.password_change_required, true);
      expect(await request(`${root}/me`, { cookie: engineerCookie }), 403);
      expect(await request('/api/auth/password', { method: 'PATCH', cookie: engineerCookie,
        body: { current_password: password, new_password: engineerPassword } }), 200);
      expect(await request('/api/auth/me', { cookie: engineerCookie }), 401);
      engineerCookie = (await login(engineer.email, engineerPassword)).cookie;
    });

    await t.test('engineer sees own profile but not other accounts or admin APIs', async () => {
      assert.equal(expect(await request(`${root}/me`, { cookie: engineerCookie }), 200).engineer.id, engineer.id);
      for (const path of [root, `${root}/${engineer.id}`, '/api/users', '/api/admin/dashboard', '/api/services/admin/all', '/api/projects/admin/all', '/api/messages', '/api/consultations', '/api/consultations/me', '/api/consultations/1', '/api/appointments', '/api/appointments/me', '/api/appointments/1']) {
        expect(await request(path, { cookie: engineerCookie }), 403);
      }
      expect(await create(input, engineerCookie), 403);
      expect(await patch(engineer.id, { discipline: 'Architecture' }, engineerCookie), 403);
      expect(await request('/api/consultations', { method: 'POST', cookie: engineerCookie, body: {
        full_name: input.full_name, email: input.email,
      } }), 403);
      expect(await request('/api/users/me', { method: 'PATCH', cookie: engineerCookie, body: { phone: null } }), 200);
      expect(await request('/api/users/me', { method: 'PATCH', cookie: engineerCookie, body: { role: 'admin' } }), 400);
    });

    await t.test('admin listing, professional editing and dashboard counts', async () => {
      const data = expect(await request(`${root}?search=${encodeURIComponent(prefix)}&status=active&limit=1`, { cookie: adminCookie }), 200);
      assert.equal(data.pagination.total, 1);
      assert.equal(data.engineers[0].id, engineer.id);
      assert.ok(!('password_hash' in data.engineers[0]));
      const accounts = expect(await request(`/api/users?role=engineer&search=${encodeURIComponent(prefix)}`, { cookie: adminCookie }), 200);
      assert.equal(accounts.pagination.total, 1);
      expect(await request(`${root}?page=0`, { cookie: adminCookie }), 400);
      expect(await request(`${root}/${client.id}`, { cookie: adminCookie }), 404);
      const edited = expect(await patch(engineer.id, { specialization: null, designation: 'Senior Engineer' }), 200).engineer;
      assert.equal(edited.specialization, null);
      assert.equal(edited.designation, 'Senior Engineer');
      assert.equal(edited.discipline, input.discipline);
      expect(await patch(engineer.id, {}), 400);
      expect(await patch(engineer.id, { role: 'admin' }), 400);
      const counts = expect(await request('/api/admin/dashboard', { cookie: adminCookie }), 200).summary.users;
      assert.equal(counts.engineers, before.engineers + 1);
      assert.equal(counts.active_engineers, before.active_engineers + 1);
    });

    await t.test('database role integrity and account deactivation', async () => {
      await assert.rejects(pool.query('INSERT INTO engineer_profiles (user_id,discipline) VALUES ($1,$2)', [client.id, 'Invalid']), { code: '23503' });
      await assert.rejects(pool.query('UPDATE users SET role = $2 WHERE id = $1', [engineer.id, 'client']), { code: '23503' });
      expect(await accountStatus(engineer.id, false), 200);
      expect(await request(`${root}/me`, { cookie: engineerCookie }), 401);
      expect(await request('/api/auth/login', { method: 'POST', body: { email: engineer.email, password: engineerPassword } }), 401);
      const inactive = expect(await request(`${root}?search=${encodeURIComponent(prefix)}&status=inactive`, { cookie: adminCookie }), 200);
      assert.equal(inactive.pagination.total, 1);
      const counts = expect(await request('/api/admin/dashboard', { cookie: adminCookie }), 200).summary.users;
      assert.equal(counts.active_engineers, before.active_engineers);
      expect(await accountStatus(engineer.id, true), 200);
      const fresh = await login(engineer.email, engineerPassword);
      expect(await request(`${root}/me`, { cookie: fresh.cookie }), 200);
    });
  } finally {
    try {
      // Exact unique prefix ensures only this suite's accounts are removed.
      await pool.query('DELETE FROM users WHERE email = ANY($1::text[])', [[
        `ndtest+${prefix}-admin@gmail.com`, `ndtest+${prefix}-client@gmail.com`, `ndtest+${prefix}-engineer@gmail.com`,
      ]]);
    } finally {
      if (server) await new Promise(resolve => server.close(resolve));
      await pool.end();
    }
  }
});
