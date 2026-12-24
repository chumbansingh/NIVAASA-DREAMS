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
const prefix = `phase3f-${randomUUID()}`;
const password = 'Phase3F-test-only-password!';
const root = '/api/messages';
const userIds = [];
const email = `ndtest+${prefix}@gmail.com`;

test('Phase 3F messages: submission, admin inbox, read status and abuse prevention', async t => {
  let server;
  try {
    const hash = await bcrypt.hash(password, 12);
    async function createUser(role) {
      const { rows } = await pool.query(
        'INSERT INTO users (full_name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, email',
        [`${prefix} ${role}`, `ndtest+${prefix}-${role}@gmail.com`, hash, role],
      );
      userIds.push(rows[0].id);
      return rows[0];
    }
    const admin = await createUser('admin');
    const client = await createUser('client');
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    async function request(path, { method = 'GET', body, cookie, origin = env.origins[0] } = {}) {
      const headers = {};
      if (origin !== null) headers.Origin = origin;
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
      const result = await request('/api/auth/login', { method: 'POST', body: { email: user.email, password } });
      expect(result, 200);
      return result.response.headers.get('set-cookie').split(';')[0];
    }
    const adminCookie = await login(admin);
    const clientCookie = await login(client);
    const input = { name: ` ${prefix} Sender `, email: email.toUpperCase(),
      phone: '9800000000', subject: 'Architectural enquiry',
      message: `First line\n${'x'.repeat(250)}\nunique-tail-${prefix}` };
    const post = (body, cookie) => request(root, { method: 'POST', body, cookie });
    const detail = (id, cookie = adminCookie) => request(`${root}/${id}`, { cookie });
    const mark = (id, body, cookie = adminCookie) => request(`${root}/${id}/read`, { method: 'PATCH', body, cookie });
    const remove = (id, cookie = adminCookie) => request(`${root}/${id}`, { method: 'DELETE', cookie });
    const search = `search=${encodeURIComponent(prefix)}`;
    const list = query => request(`${root}?${search}${query ? `&${query}` : ''}`, { cookie: adminCookie });
    let firstId, secondId;

    await t.test('public submission and minimal receipt; authenticated visitors can also submit', async () => {
      const first = expect(await post(input), 201);
      firstId = first.id;
      assert.deepEqual(Object.keys(first).sort(), ['created_at', 'id']);
      const second = expect(await post({ name: prefix, email, message: 'Second enquiry' }, clientCookie), 201);
      secondId = second.id;
      const stored = expect(await detail(firstId), 200);
      assert.equal(stored.name, input.name.trim());
      assert.equal(stored.email, email);
      assert.equal(stored.message, input.message);
      assert.equal(stored.is_read, false);
      assert.equal(expect(await detail(secondId), 200).subject, null);
      assert.equal(expect(await detail(secondId), 200).phone, null);
    });

    await t.test('strict validation and trusted Origin checks', async () => {
      for (const body of [
        { ...input, name: ' ' }, { ...input, email: 'invalid' },
        { ...input, message: ' ' }, { ...input, message: 'x'.repeat(5001) },
        { ...input, phone: '1------' }, { ...input, subject: 'x'.repeat(151) },
        { ...input, is_read: true }, { ...input, user_id: client.id },
        { ...input, message: 'text\u0000text' }, { ...input, name: 42 },
      ]) expect(await post(body), 400);
      expect(await request(root, { method: 'POST', body: input, origin: null }), 403);
      expect(await request(root, { method: 'POST', body: input, origin: 'https://untrusted.example' }), 403);
    });

    await t.test('only admins can read, update or delete messages', async () => {
      expect(await request(root), 401);
      expect(await request(`${root}/${firstId}`), 401);
      expect(await request(`${root}/${firstId}/read`, { method: 'PATCH', body: { is_read: true } }), 401);
      expect(await request(`${root}/${firstId}`, { method: 'DELETE' }), 401);
      expect(await request(root, { cookie: clientCookie }), 403);
      expect(await detail(firstId, clientCookie), 403);
      expect(await mark(firstId, { is_read: true }, clientCookie), 403);
      expect(await remove(firstId, clientCookie), 403);
      expect(await detail(0), 400);
      expect(await detail(2147483647), 404);
    });

    await t.test('pagination, literal search and read/unread filters', async () => {
      const first = expect(await list('limit=1'), 200);
      assert.deepEqual(first.pagination, { page: 1, limit: 1, total: 2, total_pages: 2 });
      assert.deepEqual(first.messages.map(m => m.id), [secondId]);
      const next = expect(await list('limit=1&page=2'), 200);
      assert.equal(next.messages[0].id, firstId);
      assert.equal(next.messages[0].preview, input.message.slice(0, 200));
      assert.ok(!Object.hasOwn(next.messages[0], 'message'));
      const beyond = expect(await list('limit=1&page=3'), 200);
      assert.equal(beyond.pagination.total, 2);
      assert.deepEqual(beyond.messages, []);
      assert.equal(expect(await list('status=unread'), 200).pagination.total, 2);
      assert.equal(expect(await list('status=read'), 200).pagination.total, 0);
      const tail = expect(await request(`${root}?search=${encodeURIComponent(`UNIQUE-TAIL-${prefix.toUpperCase()}`)}`, { cookie: adminCookie }), 200);
      assert.deepEqual(tail.messages.map(m => m.id), [firstId]);
      const literal = expect(await request(`${root}?search=${encodeURIComponent(prefix + "%_' OR 1=1 --")}`, { cookie: adminCookie }), 200);
      assert.equal(literal.pagination.total, 0);
      for (const q of ['page=0', 'limit=101', 'status=invalid', 'is_read=true', 'page=1&page=2']) {
        expect(await request(`${root}?${q}`, { cookie: adminCookie }), 400);
      }
    });

    await t.test('explicit read/unread status changes and permanent admin deletion', async () => {
      assert.equal(expect(await detail(firstId), 200).is_read, false);
      assert.equal(expect(await mark(firstId, { is_read: true }), 200).is_read, true);
      assert.equal(expect(await mark(firstId, { is_read: true }), 200).is_read, true);
      assert.equal(expect(await list('status=read'), 200).pagination.total, 1);
      assert.equal(expect(await list('status=unread'), 200).pagination.total, 1);
      assert.equal(expect(await mark(firstId, { is_read: false }), 200).is_read, false);
      expect(await mark(firstId, { is_read: 'true' }), 400);
      expect(await mark(firstId, { is_read: true, message: 'modified' }), 400);
      expect(await mark(2147483647, { is_read: true }), 404);
      assert.deepEqual(expect(await remove(secondId), 200), { id: secondId });
      expect(await detail(secondId), 404);
      expect(await remove(secondId), 404);
      assert.equal(expect(await list(), 200).pagination.total, 1);
    });

    await t.test('contact submission rate limiting is independent of inbox access', async () => {
      let limited = false;
      for (let i = 0; i < 21; i++) {
        const result = await post({});
        if (result.response.status === 429) {
          expect(result, 429);
          limited = true;
          break;
        }
        expect(result, 400);
      }
      assert.ok(limited, 'Expected contact submission rate limiter');
      expect(await list(), 200);
    });
  } finally {
    try {
      await pool.query('DELETE FROM messages WHERE email = $1', [email]);
      if (userIds.length) await pool.query('DELETE FROM users WHERE id = ANY($1::integer[])', [userIds]);
    } finally {
      if (server) await new Promise(resolve => server.close(resolve));
      await pool.end();
    }
  }
});
