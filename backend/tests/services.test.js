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

const prefix = `phase3b-${randomUUID()}`;
const password = 'Phase3B-test-only-password!';
const origin = env.origins[0];
const userIds = [];
const serviceIds = [];
let consultationId;

test('Phase 3B services: CRUD, visibility, validation and pagination', async t => {
  let server;
  try {
    const hash = await bcrypt.hash(password, 12);
    async function createUser(role) {
      const email = `${prefix}-${role}@example.com`;
      const { rows } = await pool.query(
        `INSERT INTO users (full_name, email, password_hash, role)
         VALUES ($1, $2, $3, $4) RETURNING id, email`,
        [`${prefix} ${role}`, email, hash, role],
      );
      userIds.push(rows[0].id);
      return rows[0];
    }
    const admin = await createUser('admin');
    const client = await createUser('client');
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    async function request(path, { method = 'GET', cookie, body } = {}) {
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
    const clientCookie = await login(client);
    const root = '/api/services';
    const adminRoot = `${root}/admin/all`;
    const search = `search=${encodeURIComponent(prefix)}`;
    const write = (path, method, body, cookie = adminCookie) => request(path, { method, body, cookie });
    async function create(fields) {
      const service = expect(await write(root, 'POST', fields), 201);
      serviceIds.push(service.id);
      return service;
    }
    let first, second, hidden;

    await t.test('public access and administrator-only mutations', async () => {
      expect(await request(root), 200);
      expect(await request(adminRoot), 401);
      expect(await request(adminRoot, { cookie: clientCookie }), 403);
      expect(await request(`${root}/admin/1`, { cookie: clientCookie }), 403);
      expect(await request(root, { method: 'POST', body: { title: 'Unauthorized' } }), 401);
      expect(await write(root, 'POST', { title: 'Unauthorized' }, clientCookie), 403);
      expect(await write(`${root}/1`, 'PATCH', { title: 'Unauthorized' }, clientCookie), 403);
      expect(await write(`${root}/1`, 'DELETE', undefined, clientCookie), 403);
    });

    await t.test('strict input validation', async () => {
      for (const body of [
        {}, { title: '   ' }, { title: null }, { title: 'a'.repeat(151) },
        { title: 'Bad\u0000title' }, { title: 'Valid', description: 'a'.repeat(10001) },
        { title: 'Valid', is_active: 'false' }, { title: 'Valid', id: 5 },
        { title: 'Valid', icon: '<svg>' }, { title: 'Valid', image_url: 'javascript:alert(1)' },
        { title: 'Valid', image_url: 'http://example.com/image.jpg' },
        { title: 'Valid', image_url: '/images/%2e%2e/secret' },
        { title: 'Valid', image_url: 'https://user:pass@example.com/image.jpg' },
      ]) expect(await write(root, 'POST', body), 400);
      for (const query of ['page=0', 'limit=101', 'page=1.5', 'page=1&page=2', 'unknown=x', 'status=inactive']) {
        expect(await request(`${root}?${query}`), 400);
      }
      expect(await request(`${adminRoot}?status=invalid`, { cookie: adminCookie }), 400);
      for (const id of ['0', '-1', 'abc', '2147483648']) expect(await request(`${root}/${id}`), 400);
    });

    await t.test('create, public visibility and admin details', async () => {
      first = await create({ title: `  ${prefix} architecture  `, description: 'Architectural design', icon: 'Building2', image_url: '/images/architecture.webp' });
      second = await create({ title: `${prefix} structural`, description: 'Structural engineering', image_url: 'https://example.com/project.webp' });
      hidden = await create({ title: `${prefix} hidden`, is_active: false });
      assert.equal(first.title, `${prefix} architecture`);
      assert.equal(first.is_active, true);
      assert.equal(hidden.is_active, false);
      assert.equal(expect(await request(`${root}/${first.id}`), 200).id, first.id);
      expect(await request(`${root}/${hidden.id}`), 404);
      assert.equal(expect(await request(`${root}/admin/${hidden.id}`, { cookie: adminCookie }), 200).is_active, false);
    });

    await t.test('consistent pagination, literal search and visibility filtering', async () => {
      const list = expect(await request(`${root}?${search}&limit=1&page=1`), 200);
      assert.equal(list.services.length, 1);
      assert.equal(list.services[0].id, first.id);
      assert.deepEqual(list.pagination, { page: 1, limit: 1, total: 2, total_pages: 2 });
      const next = expect(await request(`${root}?${search}&limit=1&page=2`), 200);
      assert.equal(next.services[0].id, second.id);
      const beyond = expect(await request(`${root}?${search}&limit=1&page=3`), 200);
      assert.equal(beyond.services.length, 0);
      assert.equal(beyond.pagination.total, 2);
      const insensitive = expect(await request(`${root}?search=${encodeURIComponent(prefix.toUpperCase())}`), 200);
      assert.equal(insensitive.pagination.total, 2);
      const literal = expect(await request(`${root}?search=${encodeURIComponent(prefix + "%_' OR 1=1 --")}`), 200);
      assert.equal(literal.pagination.total, 0);
      const all = expect(await request(`${adminRoot}?${search}`, { cookie: adminCookie }), 200);
      assert.equal(all.pagination.total, 3);
      const inactive = expect(await request(`${adminRoot}?${search}&status=inactive`, { cookie: adminCookie }), 200);
      assert.deepEqual(inactive.services.map(s => s.id), [hidden.id]);
    });

    await t.test('partial update, explicit null and preserved fields', async () => {
      expect(await write(`${root}/${first.id}`, 'PATCH', {}), 400);
      expect(await write(`${root}/${first.id}`, 'PATCH', { title: null }), 400);
      expect(await write(`${root}/${first.id}`, 'PATCH', { created_at: '2020-01-01' }), 400);
      const changed = expect(await write(`${root}/${first.id}`, 'PATCH', { description: null, icon: null, image_url: null }), 200);
      assert.equal(changed.description, null);
      assert.equal(changed.icon, null);
      assert.equal(changed.image_url, null);
      assert.equal(changed.title, first.title);
      assert.equal(changed.is_active, true);
      assert.ok(new Date(changed.updated_at) >= new Date(first.updated_at));
      const legacy = expect(await write(`${root}/${first.id}`, 'PUT', { icon: 'House' }), 200);
      assert.equal(legacy.icon, 'House');
      expect(await write(`${root}/2147483647`, 'PATCH', { is_active: true }), 404);
    });

    await t.test('deactivation retains consultation history and supports reactivation', async () => {
      const { rows } = await pool.query(
        `INSERT INTO consultations (user_id, service_id, full_name, email)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [client.id, first.id, 'Service test client', client.email],
      );
      consultationId = rows[0].id;
      expect(await write(`${root}/${first.id}`, 'DELETE'), 200);
      expect(await write(`${root}/${first.id}`, 'DELETE'), 200);
      expect(await request(`${root}/${first.id}`), 404);
      const { rows: links } = await pool.query('SELECT service_id FROM consultations WHERE id = $1', [consultationId]);
      assert.equal(links[0].service_id, first.id);
      assert.equal(expect(await request(`${root}/admin/${first.id}`, { cookie: adminCookie }), 200).is_active, false);
      const restored = expect(await write(`${root}/${first.id}`, 'PATCH', { is_active: true }), 200);
      assert.equal(restored.is_active, true);
      expect(await request(`${root}/${first.id}`), 200);
      expect(await write(`${root}/${first.id}`, 'PATCH', { is_active: false }), 200);
      expect(await request(`${root}/${first.id}`), 404);
    });
  } finally {
    try {
      if (consultationId) await pool.query('DELETE FROM consultations WHERE id = $1', [consultationId]);
      if (serviceIds.length) await pool.query('DELETE FROM services WHERE id = ANY($1::integer[])', [serviceIds]);
      if (userIds.length) await pool.query('DELETE FROM users WHERE id = ANY($1::integer[])', [userIds]);
    } finally {
      if (server) await new Promise(resolve => server.close(resolve));
      await pool.end();
    }
  }
});