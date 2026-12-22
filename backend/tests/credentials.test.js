import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
if (process.env.DB_NAME !== 'nivaasa_dreams_test') throw new Error('Set DB_NAME=nivaasa_dreams_test explicitly');
process.env.NODE_ENV = 'test';
const { env } = await import('../config/env.js');
if (!['localhost','127.0.0.1','::1'].includes(env.DB_HOST)) throw new Error('Local test database required');
const { default: pool } = await import('../config/db.js');
const { default: app } = await import('../app.js');
const { default: bcrypt } = await import('bcrypt');
const { default: jwt } = await import('jsonwebtoken');
const prefix = `credentials-${randomUUID()}`;
const password = 'Test-Original-Password-2026!';
const changed = 'Test-Changed-Password-2026!';
const recovered = 'Test-Recovered-Password-2026!';

test('Phase 5A password changes, restricted recovery and credential revocation', async t => {
  const ids = [];
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const hash = await bcrypt.hash(password,12);
    async function fixture(role, suffix) {
      const email = `${prefix}-${suffix}@example.test`;
      const { rows: [user] } = await pool.query('INSERT INTO users(full_name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id,email', ['Credential test', email, hash, role]);
      ids.push(user.id); return user;
    }
    const admin = await fixture('admin','admin');
    const client = await fixture('client','client');
    const expired = await fixture('client','expired');
    async function call(path, method='GET', cookie, body) {
      const response = await fetch(base+path, { method, headers: { Origin: env.origins[0], ...(cookie?{Cookie:cookie}:{}), ...(body!==undefined?{'Content-Type':'application/json'}:{}) }, ...(body!==undefined?{body:JSON.stringify(body)}:{}) });
      return { response, body: await response.json() };
    }
    function expect(result, status) { assert.equal(result.response.status,status,JSON.stringify(result.body)); return result.body.data; }
    async function login(user, pw, expected=200) {
      const result = await call('/auth/login','POST',null,{email:user.email,password:pw});
      const data = expect(result,expected);
      return expected===200?{cookie:result.response.headers.get('set-cookie').split(';')[0],user:data.user}:null;
    }
    const ac = (await login(admin,password)).cookie;
    let cc = (await login(client,password)).cookie;
    const legacy = jwt.sign({},Buffer.from(env.JWT_SECRET,'hex'),{algorithm:'HS256',issuer:'nivaasa-api',audience:'nivaasa-web',subject:String(client.id),expiresIn:'1h'});
    const change = (cookie,current_password,new_password) => call('/auth/password','PATCH',cookie,{current_password,new_password});
    const reset = (cookie,id,admin_password) => call(`/users/${id}/password-reset`,'POST',cookie,{admin_password});
    await t.test('legacy token rejected, current password verified, old sessions revoked', async () => {
      expect(await call('/auth/me','GET',`nivaasa_session=${legacy}`),401);
      const user = expect(await call('/auth/me','GET',cc),200).user;
      assert.ok(!('credential_version' in user) && !('password_hash' in user));
      expect(await change(cc,'wrong',changed),400);
      const result = await change(cc,password,changed); expect(result,200);
      assert.match(result.response.headers.get('set-cookie'),/nivaasa_session=;/);
      expect(await call('/auth/me','GET',cc),401);
      await login(client,password,401);
      cc = (await login(client,changed)).cookie;
      const {rows:[stored]} = await pool.query('SELECT password_hash,credential_version FROM users WHERE id=$1',[client.id]);
      assert.equal(stored.credential_version,1); assert.ok(await bcrypt.compare(changed,stored.password_hash));
    });
    await t.test('administrator reauthentication and restricted temporary credential', async () => {
      expect(await reset(cc,client.id,changed),403);
      expect(await reset(ac,client.id,'wrong'),400);
      expect(await reset(ac,admin.id,password),403);
      const receipt = expect(await reset(ac,client.id,password),200);
      assert.match(receipt.temporary_password,/^[A-Za-z0-9_-]{43}$/);
      assert.ok(Date.parse(receipt.expires_at)>Date.now());
      expect(await call('/auth/me','GET',cc),401);
      const temporary = await login(client,receipt.temporary_password);
      assert.equal(temporary.user.password_change_required,true);
      const tc = temporary.cookie;
      expect(await call('/users/me','GET',tc),403);
      expect(await call('/appointments/me','GET',tc),403);
      expect(await call('/consultations','POST',tc,{full_name:'Test',email:client.email}),403);
      expect(await call('/notifications','GET',tc),403);
      expect(await change(tc,receipt.temporary_password,recovered),200);
      expect(await call('/auth/me','GET',tc),401);
      const next = await login(client,recovered);
      assert.equal(next.user.password_change_required,false);
      expect(await call('/users/me','GET',next.cookie),200);
      await login(client,receipt.temporary_password,401);
      const {rows} = await pool.query('SELECT * FROM activity_logs WHERE entity_type=$1 AND entity_id=$2',['users',client.id]);
      assert.ok(rows.some(r=>r.actor_id===admin.id && r.changed_fields.includes('credential_version')));
      const audit = JSON.stringify(rows);
      for(const secret of [password,changed,recovered,receipt.temporary_password,hash]) assert.ok(!audit.includes(secret));
    });
    await t.test('expired temporary credentials fail login and existing session', async () => {
      const temporary = expect(await reset(ac,expired.id,password),200).temporary_password;
      const session = await login(expired,temporary);
      await pool.query("UPDATE users SET temporary_password_expires_at=NOW()-interval '1 second' WHERE id=$1",[expired.id]);
      expect(await call('/auth/me','GET',session.cookie),401);
      await login(expired,temporary,401);
    });
  } finally {
    try {
      await pool.query("DELETE FROM activity_logs WHERE entity_type='users' AND entity_id=ANY($1::integer[])",[ids]);
      await pool.query('DELETE FROM users WHERE id=ANY($1::integer[])',[ids]);
    } finally { await new Promise(resolve=>server.close(resolve)); await pool.end(); }
  }
});
