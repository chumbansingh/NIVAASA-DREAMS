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
const prefix = `phase3d-${randomUUID()}`;
const password = 'Phase3D-test-only-password!';
const root = '/api/consultations';
const userIds = [], serviceIds = [], consultationIds = [], appointmentIds = [];

test('Phase 3D consultations: submission, ownership, privacy and review', async t => {
  let server;
  try {
    const hash = await bcrypt.hash(password, 12);
    async function createUser(label, role) {
      const { rows } = await pool.query(
        `INSERT INTO users (full_name, email, password_hash, role)
         VALUES ($1, $2, $3, $4) RETURNING id, email`,
        [`${prefix} ${label}`, `ndtest+${prefix}-${label}@gmail.com`, hash, role],
      );
      userIds.push(rows[0].id);
      return rows[0];
    }
    async function createService(active) {
      const { rows } = await pool.query('INSERT INTO services (title, is_active) VALUES ($1, $2) RETURNING id, title',
        [`${prefix} ${active ? 'active' : 'inactive'} service`, active]);
      serviceIds.push(rows[0].id);
      return rows[0];
    }
    const admin = await createUser('admin', 'admin');
    const owner = await createUser('owner', 'client');
    const other = await createUser('other', 'client');
    const active = await createService(true);
    const inactive = await createService(false);
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    async function request(path, { method = 'GET', cookie, body, origin = env.origins[0] } = {}) {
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
      return result.body.data;
    }
    async function login(user) {
      const result = await request('/api/auth/login', {
        method: 'POST', body: { email: user.email, password },
      });
      expect(result, 200);
      return result.response.headers.get('set-cookie').split(';')[0];
    }
    const adminCookie = await login(admin);
    const ownerCookie = await login(owner);
    const otherCookie = await login(other);
    const body = { full_name: `${prefix} client`, email: owner.email, service_id: active.id,
      phone: '9800000000', project_type: 'Residential', location: 'Biratnagar',
      budget_range: 'NPR 50–75 lakh', preferred_date: '2099-01-01', message: 'Design consultation' };
    const search = `search=${encodeURIComponent(prefix)}`;
    const post = (input, cookie) => request(root, { method: 'POST', body: input, cookie });
    async function create(input, cookie) {
      const receipt = expect(await post(input, cookie), 201);
      consultationIds.push(receipt.id);
      assert.deepEqual(Object.keys(receipt).sort(), ['created_at', 'id', 'status']);
      assert.equal(receipt.status, 'pending');
      return receipt.id;
    }
    const change = (id, status, cookie = adminCookie) => request(`${root}/${id}/status`, {
      method: 'PATCH', cookie, body: { status },
    });
    let guestId, ownerId, otherId, secondOwnerId;

    await t.test('anonymous requests are denied; historical guest and authenticated records preserve actual ownership', async () => {
      expect(await post(body), 401);
      // A historical guest record remains visible to administrators, not to a matching email account.
      const { rows } = await pool.query(
        'INSERT INTO consultations (full_name, email, service_id) VALUES ($1,$2,$3) RETURNING id',
        [body.full_name, owner.email, active.id]);
      guestId = rows[0].id;
      consultationIds.push(guestId);
      ownerId = await create(body, ownerCookie);
      otherId = await create({ ...body, email: other.email }, otherCookie);
      secondOwnerId = await create({ full_name: body.full_name, email: owner.email }, ownerCookie);
      const guest = expect(await request(`${root}/${guestId}`, { cookie: adminCookie }), 200);
      assert.equal(guest.user_id, null);
      assert.equal(guest.email, owner.email);
      const owned = expect(await request(`${root}/${ownerId}`, { cookie: ownerCookie }), 200);
      assert.equal(owned.user_id, owner.id);
      assert.equal(owned.service_title, active.title);
      assert.equal(owned.preferred_date, '2099-01-01');
      assert.equal(owned.message, body.message);
      assert.ok(!Object.hasOwn(owned, 'password_hash'));
    });

    await t.test('reject invalid inputs, unavailable services and invalid sessions', async () => {
      for (const input of [
        { ...body, full_name: ' ' }, { ...body, email: 'invalid' },
        { ...body, phone: '1------' }, { ...body, message: 'x'.repeat(5001) },
        { ...body, preferred_date: '2000-01-01' }, { ...body, preferred_date: '2099-02-30' },
        { ...body, service_id: inactive.id }, { ...body, service_id: 0 },
        { ...body, user_id: other.id }, { ...body, status: 'reviewed' },
      ]) expect(await post(input, ownerCookie), 400);
      expect(await post({ ...body, email: other.email }, ownerCookie), 400);
      const cookieName = ownerCookie.split('=')[0];
      expect(await post(body, `${cookieName}=invalid`), 401);
      expect(await request(root, { method: 'POST', body, origin: 'https://untrusted.example' }), 403);
    });

    await t.test('ownership checks and administrator-only review', async () => {
      expect(await request(root), 401);
      expect(await request(`${root}/me`), 401);
      expect(await request(root, { cookie: ownerCookie }), 403);
      expect(await request(`${root}/${ownerId}`), 401);
      expect(await request(`${root}/${ownerId}`, { cookie: otherCookie }), 404);
      expect(await request(`${root}/${guestId}`, { cookie: ownerCookie }), 404);
      expect(await change(ownerId, 'reviewed', ownerCookie), 403);
      expect(await request(`${root}/0`, { cookie: adminCookie }), 400);
      expect(await request(`${root}/2147483647`, { cookie: adminCookie }), 404);
      expect(await request(`${root}/${otherId}`, { cookie: adminCookie }), 200);
    });

    await t.test('pagination, filters and literal searching', async () => {
      const all = expect(await request(`${root}?${search}`, { cookie: adminCookie }), 200);
      assert.equal(all.pagination.total, 4);
      const owned = expect(await request(`${root}/me?${search}&limit=1`, { cookie: ownerCookie }), 200);
      assert.deepEqual(owned.consultations.map(c => c.id), [secondOwnerId]);
      assert.deepEqual(owned.pagination, { page: 1, limit: 1, total: 2, total_pages: 2 });
      const next = expect(await request(`${root}/me?${search}&limit=1&page=2`, { cookie: ownerCookie }), 200);
      assert.deepEqual(next.consultations.map(c => c.id), [ownerId]);
      const beyond = expect(await request(`${root}/me?${search}&limit=1&page=3`, { cookie: ownerCookie }), 200);
      assert.equal(beyond.pagination.total, 2);
      assert.deepEqual(beyond.consultations, []);
      const filtered = expect(await request(`${root}?${search}&status=pending&service_id=${active.id}`, { cookie: adminCookie }), 200);
      assert.equal(filtered.pagination.total, 3);
      const literal = expect(await request(`${root}?search=${encodeURIComponent(prefix + "%_' OR 1=1 --")}`, { cookie: adminCookie }), 200);
      assert.equal(literal.pagination.total, 0);
      for (const q of ['page=0', 'limit=101', 'status=invalid', 'user_id=1', 'page=1&page=2']) {
        expect(await request(`${root}/me?${q}`, { cookie: ownerCookie }), 400);
      }
    });

    await t.test('status transitions and appointment protection', async () => {
      expect(await change(ownerId, 'completed'), 409);
      assert.equal(expect(await change(ownerId, 'reviewed'), 200).status, 'reviewed');
      assert.equal(expect(await change(ownerId, 'reviewed'), 200).status, 'reviewed');
      const { rows } = await pool.query(
        `INSERT INTO appointments (consultation_id, starts_at, ends_at)
         VALUES ($1, '2099-01-01 10:00+05:45', '2099-01-01 11:00+05:45') RETURNING id`, [ownerId]);
      appointmentIds.push(rows[0].id);
      expect(await change(ownerId, 'completed'), 409);
      expect(await change(ownerId, 'cancelled'), 409);
      await pool.query('UPDATE appointments SET status = $2 WHERE id = $1', [rows[0].id, 'completed']);
      assert.equal(expect(await change(ownerId, 'completed'), 200).status, 'completed');
      expect(await change(ownerId, 'reviewed'), 409);
      assert.equal(expect(await change(guestId, 'cancelled'), 200).status, 'cancelled');
      expect(await change(guestId, 'pending'), 409);
      expect(await change(otherId, 'invalid'), 400);
      expect(await change(2147483647, 'reviewed'), 404);
    });

    await t.test('concurrent terminal transitions cannot both succeed', async () => {
      expect(await change(otherId, 'reviewed'), 200);
      const results = await Promise.all([change(otherId, 'completed'), change(otherId, 'cancelled')]);
      assert.deepEqual(results.map(r => r.response.status).sort(), [200, 409]);
    });

    await t.test('authenticated submission rate limiting', async () => {
      let limited = false;
      for (let i = 0; i < 21; i++) {
        const result = await post({}, ownerCookie);
        if (result.response.status === 429) {
          expect(result, 429);
          limited = true;
          break;
        }
        expect(result, 400);
      }
      assert.ok(limited, 'Expected submission rate limiter to reject repeated requests');
    });
  } finally {
    try {
      if (appointmentIds.length) await pool.query('DELETE FROM appointments WHERE id = ANY($1::integer[])', [appointmentIds]);
      if (consultationIds.length) await pool.query('DELETE FROM consultations WHERE id = ANY($1::integer[])', [consultationIds]);
      if (serviceIds.length) await pool.query('DELETE FROM services WHERE id = ANY($1::integer[])', [serviceIds]);
      if (userIds.length) await pool.query('DELETE FROM users WHERE id = ANY($1::integer[])', [userIds]);
    } finally {
      if (server) await new Promise(resolve => server.close(resolve));
      await pool.end();
    }
  }
});
