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
const prefix = `phase3e-${randomUUID()}`;
const password = 'Phase3E-test-only-password!';
const root = '/api/appointments';
const userIds = [], consultationIds = [];

// Future dates in Nepal, with a local-midnight slot that falls on the previous UTC day.
const day = new Date(Date.now() + 14 * 86400000 + 345 * 60000).toISOString().slice(0, 10);
const slot = (start, end) => ({ starts_at: `${day}T${start}:00+05:45`, ends_at: `${day}T${end}:00+05:45` });

test('Phase 3E appointments: scheduling, ownership, calendar integrity and lifecycle', async t => {
  let server;
  try {
    const hash = await bcrypt.hash(password, 12);
    async function createUser(label, role) {
      const { rows } = await pool.query(
        'INSERT INTO users (full_name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, email',
        [`${prefix} ${label}`, `${prefix}-${label}@example.com`, hash, role]);
      userIds.push(rows[0].id);
      return rows[0];
    }
    async function consultation(user, status = 'reviewed') {
      const { rows } = await pool.query(
        'INSERT INTO consultations (user_id, full_name, email, status) VALUES ($1, $2, $3, $4) RETURNING id',
        [user?.id ?? null, prefix, user?.email ?? `${prefix}-guest@example.com`, status]);
      consultationIds.push(rows[0].id);
      return rows[0].id;
    }
    const admin = await createUser('admin', 'admin');
    const owner = await createUser('owner', 'client');
    const other = await createUser('other', 'client');
    const own = await consultation(owner);
    const otherConsult = await consultation(other);
    const guest = await consultation(null);
    const pending = await consultation(owner, 'pending');
    const closed = await consultation(owner, 'completed');
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    async function request(path, { method = 'GET', cookie, body } = {}) {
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
      assert.ok(Object.hasOwn(result.body, 'data'));
      return result.body.data;
    }
    async function login(user) {
      const result = await request('/api/auth/login', { method: 'POST', body: { email: user.email, password } });
      expect(result, 200);
      return result.response.headers.get('set-cookie').split(';')[0];
    }
    const adminCookie = await login(admin);
    const ownerCookie = await login(owner);
    const otherCookie = await login(other);
    const post = (input, cookie = adminCookie) => request(root, { method: 'POST', body: input, cookie });
    const patch = (id, body, cookie = adminCookie) => request(`${root}/${id}`, { method: 'PATCH', body, cookie });
    const close = (id, status) => request(`/api/consultations/${id}/status`, { method: 'PATCH', body: { status }, cookie: adminCookie });
    const input = { consultation_id: own, ...slot('00:15', '01:15'), notes: 'Internal note' };
    let appointment, otherAppointment;

    await t.test('authentication and strict validation', async () => {
      expect(await request(root), 401);
      expect(await request(`${root}/me`), 401);
      expect(await request(root, { cookie: ownerCookie }), 403);
      expect(await post(input, null), 401);
      expect(await post(input, ownerCookie), 403);
      for (const body of [
        { ...input, starts_at: `${day}T00:15:00` },
        { ...input, starts_at: '2099-02-30T00:15:00+05:45' },
        { ...input, starts_at: '2000-01-01T00:15:00+05:45' },
        { ...input, ends_at: input.starts_at },
        { ...input, consultation_id: 0 }, { ...input, notes: 'x'.repeat(5001) },
        { ...input, user_id: other.id }, { ...input, status: 'confirmed' },
      ]) expect(await post(body), 400);
      expect(await post({ ...input, consultation_id: 2147483647 }), 404);
      expect(await post({ ...input, consultation_id: pending }), 409);
      expect(await post({ ...input, consultation_id: closed }), 409);
    });

    await t.test('schedule, UTC serialization, conflict detection and adjacent slots', async () => {
      appointment = expect(await post(input), 201);
      assert.equal(appointment.status, 'scheduled');
      assert.equal(appointment.starts_at, new Date(input.starts_at).toISOString());
      assert.equal(appointment.notes, input.notes);
      expect(await post({ consultation_id: own, ...slot('03:00', '04:00') }), 409);
      expect(await post({ consultation_id: otherConsult, ...slot('00:30', '01:30') }), 409);
      otherAppointment = expect(await post({ consultation_id: otherConsult, ...slot('01:15', '02:15') }), 201);
      expect(await close(own, 'completed'), 409);
      expect(await close(own, 'cancelled'), 409);
    });

    await t.test('ownership, internal notes, Nepal calendar date and pagination', async () => {
      const visible = expect(await request(`${root}/${appointment.id}`, { cookie: ownerCookie }), 200);
      assert.equal(visible.id, appointment.id);
      assert.ok(!Object.hasOwn(visible, 'notes'));
      expect(await request(`${root}/${appointment.id}`, { cookie: otherCookie }), 404);
      expect(await patch(appointment.id, { status: 'cancelled' }, ownerCookie), 403);
      const query = `from=${day}&to=${day}&consultation_id=${own}`;
      const ownList = expect(await request(`${root}/me?${query}&limit=1`, { cookie: ownerCookie }), 200);
      assert.deepEqual(ownList.appointments.map(a => a.id), [appointment.id]);
      assert.ok(!Object.hasOwn(ownList.appointments[0], 'notes'));
      assert.deepEqual(ownList.pagination, { page: 1, limit: 1, total: 1, total_pages: 1 });
      const adminList = expect(await request(`${root}?${query}`, { cookie: adminCookie }), 200);
      assert.equal(adminList.appointments[0].notes, input.notes);
      const next = expect(await request(`${root}/me?${query}&page=2`, { cookie: ownerCookie }), 200);
      assert.equal(next.pagination.total, 1);
      assert.deepEqual(next.appointments, []);
      const hidden = expect(await request(`${root}/me?consultation_id=${own}`, { cookie: otherCookie }), 200);
      assert.equal(hidden.pagination.total, 0);
      for (const query of ['page=0', 'limit=101', 'status=invalid', 'from=2099-02-30', 'from=2099-02-01&to=2099-01-01', 'user_id=1']) {
        expect(await request(`${root}?${query}`, { cookie: adminCookie }), 400);
      }
    });

    await t.test('confirmation, rescheduling, rollback on conflict and cancellation', async () => {
      expect(await patch(appointment.id, {}), 400);
      expect(await patch(appointment.id, { consultation_id: otherConsult }), 400);
      expect(await patch(appointment.id, { status: 'completed' }), 409);
      assert.equal(expect(await patch(appointment.id, { status: 'confirmed' }), 200).status, 'confirmed');
      expect(await patch(appointment.id, { status: 'completed' }), 409);
      expect(await patch(appointment.id, { ...slot('01:30', '02:30') }), 409);
      const unchanged = expect(await request(`${root}/${appointment.id}`, { cookie: adminCookie }), 200);
      assert.equal(unchanged.status, 'confirmed');
      assert.equal(unchanged.starts_at, appointment.starts_at);
      const moved = expect(await patch(appointment.id, { ...slot('03:00', '04:00'), notes: null }), 200);
      assert.equal(moved.status, 'scheduled');
      assert.equal(moved.notes, null);
      assert.equal(expect(await patch(appointment.id, { ends_at: `${day}T04:30:00+05:45` }), 200).ends_at,
        new Date(`${day}T04:30:00+05:45`).toISOString());
      expect(await patch(appointment.id, { starts_at: `${day}T05:00:00+05:45` }), 400);
      expect(await patch(appointment.id, { status: 'confirmed', ...slot('03:00', '04:00') }), 400);
      assert.equal(expect(await patch(appointment.id, { status: 'cancelled' }), 200).status, 'cancelled');
      expect(await patch(appointment.id, { status: 'cancelled' }), 200);
      expect(await patch(appointment.id, { status: 'scheduled' }), 409);
      expect(await patch(appointment.id, { notes: 'changed' }), 409);
      const guestAppointment = expect(await post({ consultation_id: guest, ...slot('03:00', '04:00') }), 201);
      expect(await request(`${root}/${guestAppointment.id}`, { cookie: ownerCookie }), 404);
      expect(await close(own, 'completed'), 200);
      expect(await post({ consultation_id: own, ...slot('05:00', '06:00') }), 409);
    });

    await t.test('completion after meeting end and subsequent appointment', async () => {
      const c = await consultation(owner);
      const { rows } = await pool.query(
        `INSERT INTO appointments (consultation_id, starts_at, ends_at, status)
         VALUES ($1, NOW() - INTERVAL '2 hours', NOW() - INTERVAL '1 hour', 'confirmed') RETURNING id`, [c]);
      const id = rows[0].id;
      assert.equal(expect(await patch(id, { status: 'completed' }), 200).status, 'completed');
      expect(await patch(id, { status: 'confirmed' }), 409);
      expect(await post({ consultation_id: c, ...slot('05:00', '06:00') }), 201);
    });

    await t.test('concurrent booking and consultation closing cannot violate business rules', async () => {
      const first = await consultation(owner);
      const second = await consultation(other);
      const overlap = await Promise.all([first, second].map(id => post({ consultation_id: id, ...slot('07:00', '08:00') })));
      assert.deepEqual(overlap.map(r => r.response.status).sort(), [201, 409]);
      const same = await consultation(owner);
      const duplicates = await Promise.all([
        post({ consultation_id: same, ...slot('09:00', '10:00') }),
        post({ consultation_id: same, ...slot('10:00', '11:00') }),
      ]);
      assert.deepEqual(duplicates.map(r => r.response.status).sort(), [201, 409]);
      const race = await consultation(owner);
      const results = await Promise.all([post({ consultation_id: race, ...slot('12:00', '13:00') }), close(race, 'cancelled')]);
      const statuses = results.map(r => r.response.status);
      assert.ok((statuses[0] === 201 && statuses[1] === 409) || (statuses[0] === 409 && statuses[1] === 200), JSON.stringify(statuses));
      const { rows } = await pool.query(
        `SELECT c.status, EXISTS (SELECT 1 FROM appointments a WHERE a.consultation_id = c.id
         AND a.status IN ('scheduled', 'confirmed')) AS active FROM consultations c WHERE c.id = $1`, [race]);
      assert.equal(rows[0].status === 'cancelled', !rows[0].active);
    });
  } finally {
    try {
      if (consultationIds.length) {
        await pool.query('DELETE FROM appointments WHERE consultation_id = ANY($1::integer[])', [consultationIds]);
        await pool.query('DELETE FROM consultations WHERE id = ANY($1::integer[])', [consultationIds]);
      }
      if (userIds.length) await pool.query('DELETE FROM users WHERE id = ANY($1::integer[])', [userIds]);
    } finally {
      if (server) await new Promise(resolve => server.close(resolve));
      await pool.end();
    }
  }
});