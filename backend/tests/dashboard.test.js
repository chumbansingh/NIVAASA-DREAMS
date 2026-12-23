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
const prefix = `phase3g-${randomUUID()}`;
const password = 'Phase3G-test-only-password!';
const email = `ndtest+${prefix}@gmail.com`;
const root = '/api/admin/dashboard';

test('Phase 3G dashboard: authorization, live aggregates and recent records', async t => {
  let server;
  const users = [], services = [], projects = [], consultations = [], appointments = [], messages = [];
  try {
    const hash = await bcrypt.hash(password, 12);
    async function insert(sql, values, ids) {
      const { rows } = await pool.query(sql, values);
      ids.push(rows[0].id);
      return rows[0];
    }
    async function createUser(role) {
      return insert(
        'INSERT INTO users (full_name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, email',
        [prefix, `ndtest+${prefix}-${role}@gmail.com`, hash, role], users,
      );
    }
    const admin = await createUser('admin');
    const client = await createUser('client');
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
    async function login(user) {
      const result = await request('/api/auth/login', { method: 'POST', body: { email: user.email, password } });
      expect(result, 200);
      return result.response.headers.get('set-cookie').split(';')[0];
    }
    const adminCookie = await login(admin);
    const clientCookie = await login(client);
    const dashboard = async () => expect(await request(root, { cookie: adminCookie }), 200);

    await t.test('dashboard is restricted to active administrators', async () => {
      expect(await request(root), 401);
      expect(await request(root, { cookie: clientCookie }), 403);
      await pool.query('UPDATE users SET is_active = false WHERE id = $1', [admin.id]);
      try {
        expect(await request(root, { cookie: adminCookie }), 401);
      } finally {
        await pool.query('UPDATE users SET is_active = true WHERE id = $1', [admin.id]);
      }
    });

    await t.test('live counts reflect database changes and lists are bounded and private', async () => {
      const before = await dashboard();
      const service = await insert('INSERT INTO services (title) VALUES ($1) RETURNING id', [prefix], services);
      await insert('INSERT INTO projects (title, client_name, is_published, status) VALUES ($1,$2,true,$3) RETURNING id', [prefix, 'Private client', 'completed'], projects);
      await insert('INSERT INTO projects (title, is_published) VALUES ($1,false) RETURNING id', [prefix], projects);
      const consultation = await insert(
        'INSERT INTO consultations (user_id, service_id, full_name, email, status, message) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
        [client.id, service.id, prefix, email, 'reviewed', 'Private enquiry text'], consultations,
      );
      // Choose a future time beyond existing active reservations in this dedicated test DB.
      const appointment = await insert(
        `WITH slot AS (
           SELECT GREATEST(now() + interval '2 days', COALESCE(max(ends_at), now()) + interval '1 day') AS starts
           FROM appointments WHERE status IN ('scheduled', 'confirmed')
         ) INSERT INTO appointments (consultation_id, starts_at, ends_at, notes)
         SELECT $1, starts, starts + interval '1 hour', $2 FROM slot RETURNING id`,
        [consultation.id, 'Private appointment notes'], appointments,
      );
      await insert(
        `INSERT INTO appointments (consultation_id, starts_at, ends_at, status)
         SELECT $1, date_trunc('day', now() AT TIME ZONE 'Asia/Kathmandu') AT TIME ZONE 'Asia/Kathmandu',
           (date_trunc('day', now() AT TIME ZONE 'Asia/Kathmandu') AT TIME ZONE 'Asia/Kathmandu') + interval '1 hour', 'completed' RETURNING id`,
        [consultation.id], appointments,
      );
      for (let i = 0; i < 6; i++) {
        await insert('INSERT INTO messages (name,email,subject,message,is_read) VALUES ($1,$2,$3,$4,$5) RETURNING id',
          [prefix, email, `Enquiry ${i}`, 'Private message content', i === 0], messages);
      }
      const data = await dashboard();
      assert.equal(data.timezone, 'Asia/Kathmandu');
      assert.ok(Number.isFinite(Date.parse(data.generated_at)));
      const delta = (group, field, amount) => assert.equal(data.summary[group][field], before.summary[group][field] + amount, `${group}.${field}`);
      delta('users', 'active_admins', 0);
      delta('services', 'active', 1);
      delta('projects', 'total', 2); delta('projects', 'published', 1); delta('projects', 'draft', 1);
      delta('projects', 'completed', 1);
      delta('consultations', 'reviewed', 1);
      delta('appointments', 'total', 2); delta('appointments', 'scheduled', 1);
      delta('appointments', 'completed', 1);
      // Compare today's count using the exact Nepal date of the snapshot.
      const { rows: [today] } = await pool.query(
        `SELECT count(*)::integer AS total FROM appointments
         WHERE status <> 'cancelled' AND assignment_status <> 'rejected' AND (starts_at AT TIME ZONE 'Asia/Kathmandu')::date = ($1::timestamptz AT TIME ZONE 'Asia/Kathmandu')::date`, [data.generated_at],
      );
      assert.equal(data.summary.appointments.today, today.total);
      delta('messages', 'total', 6); delta('messages', 'unread', 5); delta('messages', 'read', 1);
      for (const key of ['recent_consultations', 'upcoming_appointments', 'recent_messages']) {
        assert.ok(Array.isArray(data[key]) && data[key].length <= 5);
        for (const row of data[key]) {
          for (const field of ['password_hash','email','phone','message','notes','client_name']) {
            assert.ok(!Object.hasOwn(row, field), `${key} exposed ${field}`);
          }
        }
      }
      assert.deepEqual(data.recent_messages.map(m => m.id), messages.slice(1).reverse());
      assert.ok(data.recent_consultations.some(c => c.id === consultation.id));
      const { rows: [upcomingCount] } = await pool.query(
        `SELECT count(*)::integer AS total FROM appointments WHERE status IN ('scheduled','confirmed') AND assignment_status <> 'rejected' AND starts_at >= $1`,
        [data.generated_at],
      );
      assert.equal(data.summary.appointments.upcoming, upcomingCount.total);
      const { rows: expected } = await pool.query(
        `SELECT id FROM appointments WHERE status IN ('scheduled','confirmed') AND assignment_status <> 'rejected' AND starts_at >= $1
         ORDER BY starts_at, id LIMIT 5`, [data.generated_at],
      );
      assert.deepEqual(data.upcoming_appointments.map(a => a.id), expected.map(a => a.id));
      if (expected.some(a => a.id === appointment.id)) assert.ok(data.upcoming_appointments.some(a => a.id === appointment.id));
      await pool.query('UPDATE messages SET is_read = true WHERE id = $1', [messages[1]]);
      const refreshed = await dashboard();
      assert.equal(refreshed.summary.messages.unread, data.summary.messages.unread - 1);
      assert.equal(refreshed.summary.messages.read, data.summary.messages.read + 1);
    });
  } finally {
    try {
      await pool.query('DELETE FROM appointments WHERE id = ANY($1::integer[])', [appointments]);
      await pool.query('DELETE FROM consultations WHERE id = ANY($1::integer[])', [consultations]);
      await pool.query('DELETE FROM messages WHERE id = ANY($1::integer[])', [messages]);
      await pool.query('DELETE FROM projects WHERE id = ANY($1::integer[])', [projects]);
      await pool.query('DELETE FROM services WHERE id = ANY($1::integer[])', [services]);
      await pool.query('DELETE FROM users WHERE id = ANY($1::integer[])', [users]);
    } finally {
      if (server) await new Promise(resolve => server.close(resolve));
      await pool.end();
    }
  }
});
