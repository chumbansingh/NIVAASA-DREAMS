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
const prefix = `phase3i-${randomUUID()}`;
const password = 'Phase3I-test-only-password!';
const root = '/api/appointments';
const users = [], consultations = [];
const day = new Date(Date.now() + 21 * 86400000 + 345 * 60000).toISOString().slice(0, 10);
const slot = (start, end) => ({ starts_at: `${day}T${start}:00+05:45`, ends_at: `${day}T${end}:00+05:45` });

test('Phase 3I assignment, engineer calendars, decisions and concurrency', async t => {
  let server;
  try {
    const { rows: [schema] } = await pool.query(`SELECT to_regclass('public.appointment_assignments') IS NOT NULL AS ready`);
    assert.ok(schema.ready, 'Apply migration 002_engineer_assignments.sql to the test database before testing');
    const hash = await bcrypt.hash(password, 12);
    async function account(label, role) {
      const { rows: [user] } = await pool.query(
        'INSERT INTO users (full_name,email,password_hash,role) VALUES ($1,$2,$3,$4) RETURNING id,email',
        [`${prefix} ${label}`, `${prefix}-${label}@example.com`, hash, role]);
      users.push(user.id);
      if (role === 'engineer') await pool.query('INSERT INTO engineer_profiles (user_id,discipline) VALUES ($1,$2)', [user.id,'Civil Engineering']);
      return user;
    }
    const admin = await account('admin','admin');
    const client = await account('client','client');
    const other = await account('other','client');
    const a = await account('engineer-a','engineer');
    const b = await account('engineer-b','engineer');
    const c = await account('engineer-c','engineer');
    async function consultation(owner = client) {
      const { rows: [row] } = await pool.query(
        `INSERT INTO consultations (user_id,full_name,email,phone,status) VALUES ($1,$2,$3,$4,'reviewed') RETURNING id`,
        [owner.id,prefix,owner.email,'9800000000']);
      consultations.push(row.id); return row.id;
    }
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    async function request(path, { method = 'GET', cookie, body } = {}) {
      const headers = { Origin: env.origins[0] };
      if (cookie) headers.Cookie = cookie;
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const response = await fetch(`${base}${path}`, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      return { response, body: await response.json() };
    }
    function expect(result, status) {
      assert.equal(result.response.status, status, JSON.stringify(result.body));
      assert.equal(result.body.success, status < 400);
      return result.body.data;
    }
    async function login(user) {
      const result = await request('/api/auth/login', { method:'POST', body:{ email:user.email,password } });
      expect(result,200); return result.response.headers.get('set-cookie').split(';')[0];
    }
    const adminCookie = await login(admin), clientCookie = await login(client);
    const aCookie = await login(a), bCookie = await login(b);
    const get = (path,cookie = adminCookie) => request(path,{cookie});
    const post = (body,cookie = adminCookie) => request(root,{method:'POST',cookie,body});
    const patch = (path,body,cookie = adminCookie) => request(path,{method:'PATCH',cookie,body});
    const assign = (id,engineer_id,cookie = adminCookie) => patch(`${root}/${id}/assign`,{engineer_id},cookie);
    const respond = (appointment,decision,cookie,extra = {}) => patch(`${root}/assigned/${appointment.id}/decision`,{assignment_id:appointment.assignment_id,decision,...extra},cookie);
    const changeActive = (id,is_active) => patch(`/api/users/${id}/status`,{is_active});
    const own = await consultation(), second = await consultation(other), third = await consultation(other);
    let first, parallel, replacement;
    await t.test('permissions, assignment and per-engineer calendar conflict prevention', async () => {
      expect(await request(`${root}/assigned`),401);
      expect(await get(`${root}/assigned`,clientCookie),403);
      expect(await get(`${root}/assigned`,adminCookie),403);
      const input = {consultation_id:own,engineer_id:a.id,...slot('09:00','10:00'),notes:'Private admin note'};
      expect(await post(input,aCookie),403);
      expect(await post({...input,engineer_id:client.id}),400);
      first = expect(await post(input),201);
      assert.equal(first.assignment_status,'pending');
      assert.equal(first.status,'scheduled');
      assert.ok(first.assignment_id > 0);
      expect(await post({consultation_id:second,engineer_id:a.id,...slot('09:30','10:30')}),409);
      parallel = expect(await post({consultation_id:second,engineer_id:b.id,...slot('09:00','10:00')}),201);
      expect(await post({consultation_id:own,engineer_id:b.id,...slot('11:00','12:00')}),409);
      expect(await assign(first.id,b.id),409);
      assert.equal(expect(await get(`${root}/${first.id}`),200).assignment_id,first.assignment_id);
      assert.equal(expect(await get(`${root}/assigned`,aCookie),200).pagination.total,1);
      expect(await get(`${root}/assigned/${parallel.id}`,aCookie),404);
      expect(await get(`${root}/${first.id}/assignments`,aCookie),403);
      expect(await assign(first.id,b.id,aCookie),403);
      const mine = expect(await get(`${root}/assigned/${first.id}`,aCookie),200);
      assert.ok(!Object.hasOwn(mine,'notes') && !Object.hasOwn(mine,'client_email'));
      expect(await changeActive(a.id,false),409);
    });
    await t.test('acceptance, rescheduling invalidates stale assignment, client sees status', async () => {
      expect(await respond(first,'accept',bCookie),404);
      const accepted = expect(await respond(first,'accept',aCookie),200);
      assert.equal(accepted.status,'confirmed');
      assert.equal(accepted.assignment_status,'accepted');
      assert.equal(accepted.client_email,client.email);
      assert.ok(!Object.hasOwn(accepted,'notes'));
      assert.equal(expect(await get(`${root}/${first.id}`,clientCookie),200).assignment_status,'accepted');
      expect(await respond(first,'reject',aCookie,{reason:'Changed mind'}),409);
      expect(await respond(first,'complete',aCookie),409);
      replacement = expect(await patch(`${root}/${first.id}`,slot('11:00','12:00')),200);
      assert.notEqual(replacement.assignment_id,first.assignment_id);
      assert.equal(replacement.status,'scheduled');
      assert.equal(replacement.assignment_status,'pending');
      expect(await respond(first,'accept',aCookie),409);
    });
    await t.test('rejection requires reason, releases reservation and keeps consultation open', async () => {
      expect(await respond(replacement,'reject',aCookie),400);
      expect(await respond(replacement,'reject',aCookie,{reason:'   '}),400);
      assert.equal(expect(await respond(replacement,'reject',aCookie,{reason:'Site supervision conflict'}),200).assignment_status,'rejected');
      expect(await get(`${root}/assigned/${first.id}`,aCookie),404);
      const visible = expect(await get(`${root}/${first.id}`,clientCookie),200);
      assert.equal(visible.engineer_id,null);
      assert.equal(visible.assignment_status,'rejected');
      assert.ok(!Object.hasOwn(visible,'rejection_reason'));
      expect(await patch(`${root}/${first.id}`,{status:'confirmed'}),409);
      expect(await patch(`/api/consultations/${own}/status`,{status:'cancelled'}),409);
      const reopened = expect(await post({consultation_id:third,engineer_id:a.id,...slot('11:00','12:00')}),201);
      assert.equal(reopened.assignment_status,'pending');
      const reassigned = expect(await assign(first.id,b.id),200);
      assert.equal(reassigned.engineer_id,b.id);
      assert.notEqual(reassigned.assignment_id,replacement.assignment_id);
      expect(await respond(replacement,'accept',aCookie),404);
      assert.equal(expect(await respond(reassigned,'accept',bCookie),200).assignment_status,'accepted');
      const history = expect(await get(`${root}/${first.id}/assignments`),200).assignments;
      assert.deepEqual(history.map(h=>h.decision),['accepted','rejected','accepted']);
      assert.equal(history[1].rejection_reason,'Site supervision conflict');
      assert.equal(history[0].decision_by,b.id);
      assert.ok(history[1].ended_at && history[2].ended_at);
      const ownHistory = expect(await get(`${root}/assigned/history?decision=rejected`,aCookie),200);
      assert.equal(ownHistory.pagination.total,1);
      assert.equal(ownHistory.assignments[0].id,replacement.assignment_id);
      assert.ok(!Object.hasOwn(ownHistory.assignments[0],'decision_by'));
      assert.equal(expect(await get(`${root}/assigned/history?decision=rejected`,bCookie),200).pagination.total,0);
      const dashboard = expect(await get('/api/admin/dashboard'),200);
      assert.ok(dashboard.summary.appointments.awaiting_engineer >= 1);
      expect(await patch(`${root}/${reopened.id}`,{status:'cancelled'}),200);
      expect(await changeActive(a.id,false),200);
      expect(await post({consultation_id:await consultation(),engineer_id:a.id,...slot('14:00','15:00')}),400);
      expect(await changeActive(a.id,true),200);
    });
    await t.test('concurrent overlapping reservations, deactivation and assignment remain consistent', async () => {
      const x = await consultation(), y = await consultation(other);
      const results = await Promise.all([x,y].map(consultation_id=>post({consultation_id,engineer_id:a.id,...slot('15:00','16:00')})));
      assert.deepEqual(results.map(r=>r.response.status).sort(),[201,409]);
      const z = await consultation();
      const race = await Promise.all([post({consultation_id:z,engineer_id:c.id,...slot('17:00','18:00')}),changeActive(c.id,false)]);
      assert.ok((race[0].response.status===201 && race[1].response.status===409) || (race[0].response.status===400 && race[1].response.status===200),JSON.stringify(race.map(r=>r.body)));
      const { rows:[state] } = await pool.query(`SELECT is_active, EXISTS(SELECT 1 FROM appointments WHERE engineer_id=$1 AND status IN ('scheduled','confirmed')) AS reserved FROM users WHERE id=$1`,[c.id]);
      assert.ok(state.is_active || !state.reserved);
    });
    await t.test('admin override is recorded, engineer can complete ended confirmed appointment', async () => {
      const own2 = await consultation();
      const p = expect(await post({consultation_id:own2,engineer_id:b.id,...slot('18:00','19:00')}),201);
      assert.equal(expect(await patch(`${root}/${p.id}`,{status:'confirmed'}),200).assignment_status,'accepted');
      const history = expect(await get(`${root}/${p.id}/assignments`),200).assignments;
      assert.equal(history[0].decision_by,admin.id);
      // Move the fixture to the past to test completion without waiting for a real meeting.
      await pool.query(`UPDATE appointments SET starts_at=NOW()-interval '2 hours', ends_at=NOW()-interval '1 hour' WHERE id=$1`,[p.id]);
      assert.equal(expect(await respond(p,'complete',bCookie),200).status,'completed');
      expect(await respond(p,'accept',bCookie),409);
    });
  } finally {
    try {
      if (consultations.length) {
        await pool.query('DELETE FROM appointments WHERE consultation_id = ANY($1::integer[])',[consultations]);
        await pool.query('DELETE FROM consultations WHERE id = ANY($1::integer[])',[consultations]);
      }
      if (users.length) await pool.query('DELETE FROM users WHERE id = ANY($1::integer[])',[users]);
    } finally {
      if (server) await new Promise(resolve=>server.close(resolve));
      await pool.end();
    }
  }
});