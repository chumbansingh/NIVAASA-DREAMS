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

const prefix = `phase3c-${randomUUID()}`;
const password = 'Phase3C-test-only-password!';
const origin = env.origins[0];
const userIds = [];
const projectIds = [];

test('Phase 3C projects: CRUD, publication, privacy and pagination', async t => {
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
    const root = '/api/projects';
    const adminRoot = `${root}/admin/all`;
    const search = `search=${encodeURIComponent(prefix)}`;
    const write = (path, method, body, cookie = adminCookie) => request(path, { method, body, cookie });
    async function create(fields) {
      const project = expect(await write(root, 'POST', fields), 201);
      projectIds.push(project.id);
      return project;
    }
    let draft, first, second;

    await t.test('public access and administrator-only writes', async () => {
      expect(await request(root), 200);
      expect(await request(adminRoot), 401);
      expect(await request(adminRoot, { cookie: clientCookie }), 403);
      expect(await request(`${root}/admin/1`, { cookie: clientCookie }), 403);
      expect(await request(root, { method: 'POST', body: { title: 'Unauthorized' } }), 401);
      expect(await write(root, 'POST', { title: 'Unauthorized' }, clientCookie), 403);
      expect(await write(`${root}/1`, 'PATCH', { is_published: true }, clientCookie), 403);
      expect(await write(`${root}/1`, 'DELETE', undefined, clientCookie), 403);
    });

    await t.test('strict validation of dates, gallery, fields and filters', async () => {
      for (const body of [
        {}, { title: ' ' }, { title: 'a'.repeat(151) }, { title: 'Bad\u0000title' },
        { title: 'Valid', status: 'invalid' }, { title: 'Valid', is_published: 'true' },
        { title: 'Valid', start_date: '2026-02-30' }, { title: 'Valid', start_date: '0000-01-01' },
        { title: 'Valid', start_date: '2027-01-02', completion_date: '2027-01-01' },
        { title: 'Valid', images: null }, { title: 'Valid', images: Array(21).fill('/images/a.webp') },
        { title: 'Valid', images: ['javascript:alert(1)'] },
        { title: 'Valid', cover_image: '/images/%2e%2e/private' },
        { title: 'Valid', cover_image: 'https://user:pass@example.com/a.webp' },
        { title: 'Valid', cover_image: 'http://example.com/a.webp' },
        { title: 'Valid', id: 1 },
      ]) expect(await write(root, 'POST', body), 400);
      for (const query of ['page=0', 'limit=101', 'page=1.5', 'page=1&page=2', 'unknown=x', 'publication=draft', 'status=invalid']) {
        expect(await request(`${root}?${query}`), 400);
      }
      expect(await request(`${adminRoot}?publication=invalid`, { cookie: adminCookie }), 400);
      for (const id of ['0', '-1', 'abc', '2147483648']) expect(await request(`${root}/${id}`), 400);
    });

    await t.test('create projects and restrict draft and private fields', async () => {
      draft = await create({ title: `${prefix} draft`, client_name: `${prefix}-private`, category: 'Residential' });
      first = await create({ title: `${prefix} residence`, category: 'Residential', status: 'completed',
        client_name: `${prefix}-private`, location: 'Biratnagar', start_date: '2025-01-01', completion_date: '2025-06-30',
        cover_image: '/images/residence.webp', images: ['/images/front.webp', 'https://example.com/side.webp'], is_published: true });
      second = await create({ title: `${prefix} office`, category: 'Commercial', status: 'ongoing', is_published: true });
      assert.equal(draft.is_published, false);
      assert.equal(draft.status, 'ongoing');
      assert.deepEqual(draft.images, []);
      expect(await request(`${root}/${draft.id}`), 404);
      assert.equal(expect(await request(`${root}/admin/${draft.id}`, { cookie: adminCookie }), 200).client_name, `${prefix}-private`);
      const project = expect(await request(`${root}/${first.id}`), 200);
      assert.equal(project.start_date, '2025-01-01');
      assert.equal(project.completion_date, '2025-06-30');
      assert.deepEqual(project.images, first.images);
      assert.ok(!Object.hasOwn(project, 'client_name'));
      assert.ok(!Object.hasOwn(project, 'is_published'));
    });

    await t.test('stable pagination, filters and private information excluded from search', async () => {
      const list = expect(await request(`${root}?${search}&limit=1&page=1`), 200);
      assert.deepEqual(list.projects.map(p => p.id), [second.id]);
      assert.deepEqual(list.pagination, { page: 1, limit: 1, total: 2, total_pages: 2 });
      const next = expect(await request(`${root}?${search}&limit=1&page=2`), 200);
      assert.deepEqual(next.projects.map(p => p.id), [first.id]);
      assert.ok(!Object.hasOwn(next.projects[0], 'client_name'));
      const beyond = expect(await request(`${root}?${search}&limit=1&page=3`), 200);
      assert.deepEqual(beyond.projects, []);
      assert.equal(beyond.pagination.total, 2);
      const filtered = expect(await request(`${root}?${search}&category=residential&status=completed`), 200);
      assert.deepEqual(filtered.projects.map(p => p.id), [first.id]);
      const privateSearch = expect(await request(`${root}?search=${encodeURIComponent(prefix + '-private')}`), 200);
      assert.equal(privateSearch.pagination.total, 0);
      const literal = expect(await request(`${root}?search=${encodeURIComponent(prefix + "%_' OR 1=1 --")}`), 200);
      assert.equal(literal.pagination.total, 0);
      const all = expect(await request(`${adminRoot}?${search}`, { cookie: adminCookie }), 200);
      assert.equal(all.pagination.total, 3);
      const drafts = expect(await request(`${adminRoot}?${search}&publication=draft`, { cookie: adminCookie }), 200);
      assert.deepEqual(drafts.projects.map(p => p.id), [draft.id]);
      const published = expect(await request(`${adminRoot}?${search}&publication=published`, { cookie: adminCookie }), 200);
      assert.equal(published.pagination.total, 2);
    });

    await t.test('partial updates, date integrity and nullable fields', async () => {
      expect(await write(`${root}/${first.id}`, 'PATCH', {}), 400);
      expect(await write(`${root}/${first.id}`, 'PATCH', { title: null }), 400);
      expect(await write(`${root}/${first.id}`, 'PATCH', { start_date: '2025-07-01' }), 400);
      expect(await write(`${root}/${first.id}`, 'PATCH', { completion_date: '2024-12-31' }), 400);
      const changed = expect(await write(`${root}/${first.id}`, 'PATCH', {
        description: null, location: null, category: null, client_name: null,
        start_date: null, completion_date: null, cover_image: null, images: [],
      }), 200);
      for (const key of ['description', 'location', 'category', 'client_name', 'start_date', 'completion_date', 'cover_image']) assert.equal(changed[key], null);
      assert.deepEqual(changed.images, []);
      assert.equal(changed.title, first.title);
      assert.equal(changed.is_published, true);
      const legacy = expect(await write(`${root}/${first.id}`, 'PUT', { status: 'ongoing' }), 200);
      assert.equal(legacy.status, 'ongoing');
      expect(await write(`${root}/2147483647`, 'PATCH', { is_published: true }), 404);
    });

    await t.test('publish, unpublish and guarded permanent deletion', async () => {
      expect(await write(`${root}/${draft.id}`, 'PATCH', { is_published: true }), 200);
      expect(await request(`${root}/${draft.id}`), 200);
      expect(await write(`${root}/${draft.id}`, 'DELETE'), 409);
      expect(await request(`${root}/${draft.id}`), 200);
      expect(await write(`${root}/${draft.id}`, 'PATCH', { is_published: false }), 200);
      expect(await request(`${root}/${draft.id}`), 404);
      expect(await request(`${root}/admin/${draft.id}`, { cookie: adminCookie }), 200);
      assert.equal(expect(await write(`${root}/${draft.id}`, 'DELETE'), 200).id, draft.id);
      expect(await request(`${root}/admin/${draft.id}`, { cookie: adminCookie }), 404);
      expect(await write(`${root}/${draft.id}`, 'DELETE'), 404);
    });
  } finally {
    try {
      if (projectIds.length) await pool.query('DELETE FROM projects WHERE id = ANY($1::integer[])', [projectIds]);
      if (userIds.length) await pool.query('DELETE FROM users WHERE id = ANY($1::integer[])', [userIds]);
    } finally {
      if (server) await new Promise(resolve => server.close(resolve));
      await pool.end();
    }
  }
});