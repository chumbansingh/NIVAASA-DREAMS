import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';

if (process.env.DB_NAME !== 'nivaasa_dreams_test') throw new Error('Set DB_NAME=nivaasa_dreams_test explicitly');
process.env.NODE_ENV = 'test';
const { env } = await import('../config/env.js');
if (!['localhost','127.0.0.1','::1'].includes(env.DB_HOST)) throw new Error('Test database must be local');
const { default: pool } = await import('../config/db.js');
const { default: app } = await import('../app.js');
const { default: bcrypt } = await import('bcrypt');
const { withActivityTransaction } = await import('../db/queries/activityQueries.js');
const prefix = `phase3j-${randomUUID()}`;
const password = 'Phase3J-test-only-password!';
const users=[], consultations=[], messages=[], services=[], appointments=[];
const day = new Date(Date.now()+35*86400000+345*60000).toISOString().slice(0,10);
const slot = {starts_at:`${day}T10:00:00+05:45`,ends_at:`${day}T11:00:00+05:45`};
const privateText = `${prefix} PRIVATE technical requirements`;

test('Phase 3J transactional activity and notifications', async t => {
  let server;
  try {
    const {rows:[schema]} = await pool.query("SELECT to_regclass('public.activity_logs') IS NOT NULL AND to_regclass('public.notifications') IS NOT NULL AS ready");
    assert.ok(schema.ready,'Apply migration 003_activity_notifications.sql to the test database');
    const hash=await bcrypt.hash(password,12);
    async function account(label,role) {
      const {rows:[u]}=await pool.query('INSERT INTO users(full_name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id,email',
        [prefix,`ndtest+${prefix}-${label}@gmail.com`,hash,role]);
      users.push(u.id);
      if(role==='engineer') await pool.query('INSERT INTO engineer_profiles(user_id,discipline) VALUES($1,$2)',[u.id,'Civil Engineering']);
      return u;
    }
    const admin=await account('admin','admin'), client=await account('client','client'), other=await account('other','client');
    const engineer=await account('engineer','engineer'), alternate=await account('alternate','engineer');
    server=app.listen(0,'127.0.0.1'); await once(server,'listening');
    const base=`http://127.0.0.1:${server.address().port}`;
    async function request(path,{method='GET',cookie,body}={}) {
      const headers={Origin:env.origins[0]};
      if(cookie) headers.Cookie=cookie;
      if(body!==undefined) headers['Content-Type']='application/json';
      const response=await fetch(base+path,{method,headers,...(body===undefined?{}:{body:JSON.stringify(body)})});
      return {response,body:await response.json()};
    }
    function expect(result,status) {
      assert.equal(result.response.status,status,JSON.stringify(result.body));
      assert.equal(result.body.success,status<400); return result.body.data;
    }
    async function login(u) {
      const r=await request('/api/auth/login',{method:'POST',body:{email:u.email,password}});
      expect(r,200); return r.response.headers.get('set-cookie').split(';')[0];
    }
    const ac=await login(admin), cc=await login(client), oc=await login(other), ec=await login(engineer), xc=await login(alternate);
    const get=async (path,cookie=ac)=>expect(await request(path,{cookie}),200);
    const write=(path,body,cookie=ac,method='PATCH')=>request(path,{method,cookie,body});
    const notifications=(cookie,query='')=>get('/api/notifications'+query,cookie);
    const log=(query='')=>get('/api/admin/activity'+query);
    const event=(rows,name,id)=>rows.find(n=>n.event===name&&n.entity_id===id);
    async function consultation() {
      const data=expect(await write('/api/consultations',{full_name:prefix,email:client.email,message:privateText},cc,'POST'),201);
      consultations.push(data.id); return data.id;
    }
    let consultationId, appointment, notificationId;
    await t.test('authorization, login attribution, validation and scope',async()=>{
      expect(await request('/api/admin/activity'),401);
      expect(await request('/api/notifications'),401);
      for(const cookie of [cc,ec]) expect(await request('/api/admin/activity',{cookie}),403);
      expect(await request('/api/admin/activity?limit=101',{cookie:ac}),400);
      expect(await request('/api/notifications?user_id='+client.id,{cookie:ac}),400);
      const result=await log(`?actor_id=${admin.id}&action=login`);
      assert.equal(result.pagination.total,1);
      assert.equal(result.activities[0].actor_role,'admin');
      assert.equal(result.activities[0].entity_id,admin.id);
      assert.equal((await notifications(oc)).unread_count,0);
    });
    await t.test('consultation and public contact events with no private text leakage',async()=>{
      consultationId=await consultation();
      const a=await notifications(ac), c=await notifications(cc);
      assert.ok(event(a.notifications,'consultation.received',consultationId));
      assert.ok(event(c.notifications,'consultation.received',consultationId));
      expect(await write(`/api/consultations/${consultationId}/status`,{status:'reviewed'}),200);
      assert.ok(event((await notifications(cc)).notifications,'consultation.status_changed',consultationId));
      const message=expect(await request('/api/messages',{method:'POST',body:{name:prefix,email:other.email,message:privateText}}),201);
      messages.push(message.id);
      assert.ok(event((await notifications(ac)).notifications,'message.received',message.id));
      const logData=await log(`?entity_type=consultations&entity_id=${consultationId}`);
      assert.equal(logData.pagination.total,2);
      assert.equal(logData.activities[0].actor_id,admin.id);
      assert.equal(logData.activities[0].previous_state.status,'pending');
      assert.equal(logData.activities[0].current_state.status,'reviewed');
      assert.equal(logData.activities[1].actor_id,client.id);
      assert.equal((await log(`?entity_type=messages&entity_id=${message.id}`)).activities[0].actor_role,'guest');
      for(const payload of [logData,await notifications(ac),await notifications(cc)]) {
        const serialized=JSON.stringify(payload);
        for(const secret of [privateText,client.email,password,hash,'password_hash']) assert.ok(!serialized.includes(secret));
      }
    });
    await t.test('assignment, rejection, reassignment, confirmation and cancellation notify correct roles',async()=>{
      assert.ok(consultationId);
      appointment=expect(await write('/api/appointments',{consultation_id:consultationId,engineer_id:engineer.id,...slot},ac,'POST'),201);
      appointments.push(appointment.id);
      const n=event((await notifications(ec)).notifications,'appointment.scheduled',appointment.id);
      assert.ok(n); notificationId=n.id;
      assert.ok(event((await notifications(cc)).notifications,'appointment.scheduled',appointment.id));
      assert.equal((await notifications(oc)).unread_count,0);
      const decision=`/api/appointments/assigned/${appointment.id}/decision`;
      expect(await write(decision,{assignment_id:appointment.assignment_id,decision:'reject',reason:privateText},ec),200);
      assert.ok(event((await notifications(ac)).notifications,'appointment.rejected',appointment.id));
      assert.ok(event((await notifications(cc)).notifications,'appointment.rejected',appointment.id));
      assert.ok(!JSON.stringify(await notifications(cc)).includes(privateText));
      const reassigned=expect(await write(`/api/appointments/${appointment.id}/assign`,{engineer_id:alternate.id}),200);
      assert.ok(event((await notifications(xc)).notifications,'appointment.assigned',appointment.id));
      expect(await write(decision,{assignment_id:reassigned.assignment_id,decision:'accept'},xc),200);
      assert.ok(event((await notifications(cc)).notifications,'appointment.confirmed',appointment.id));
      const logs=await log(`?entity_type=appointments&entity_id=${appointment.id}`);
      assert.ok(logs.activities.some(a=>a.actor_id===alternate.id&&a.current_state.status==='confirmed'));
      const history=await log(`?entity_type=appointment_assignments&actor_id=${engineer.id}`);
      assert.ok(history.activities.some(a=>a.current_state.decision==='rejected'));
      assert.ok(!JSON.stringify(history).includes(privateText));
      expect(await write(`/api/appointments/${appointment.id}`,{status:'cancelled'}),200);
      assert.ok(event((await notifications(xc)).notifications,'appointment.cancelled',appointment.id));
    });
    await t.test('read/unread, mark all, pagination and ownership',async()=>{
      assert.ok(notificationId);
      const path=`/api/notifications/${notificationId}/read`;
      expect(await write(path,{is_read:true},oc),404);
      expect(await write(path,{is_read:true},ac),404);
      expect(await write(path,{is_read:'true'},ec),400);
      const before=await notifications(ec);
      const read=expect(await write(path,{is_read:true},ec),200);
      assert.ok(read.read_at);
      assert.equal((await notifications(ec)).unread_count,before.unread_count-1);
      assert.equal(expect(await write(path,{is_read:true},ec),200).read_at,read.read_at);
      expect(await write(path,{is_read:false},ec),200);
      const unread=await notifications(ec,'?status=unread&limit=1');
      assert.equal(unread.notifications.length,1);
      assert.equal(unread.pagination.total,before.unread_count);
      expect(await write('/api/notifications/read-all',undefined,ec),200);
      assert.equal((await notifications(ec)).unread_count,0);
      assert.ok((await notifications(cc)).unread_count>0);
    });
    await t.test('audited content changes, no-op updates, transaction rollback and context reset',async()=>{
      const s=expect(await write('/api/services',{title:prefix,description:privateText},ac,'POST'),201); services.push(s.id);
      expect(await write(`/api/services/${s.id}`,{is_active:false}),200);
      expect(await write(`/api/services/${s.id}`,{is_active:false}),200);
      const logs=await log(`?entity_type=services&entity_id=${s.id}`);
      assert.equal(logs.pagination.total,2);
      assert.deepEqual(logs.activities[0].changed_fields,['is_active']);
      assert.equal(logs.activities[0].actor_id,admin.id);
      assert.ok(!JSON.stringify(logs).includes(privateText));
      const before=(await notifications(ac)).unread_count;
      let rolledBackId;
      await assert.rejects(withActivityTransaction(admin.id,async db=>{
        const {rows:[m]}=await db.query('INSERT INTO messages(name,email,message) VALUES($1,$2,$3) RETURNING id',[prefix,other.email,privateText]);
        rolledBackId=m.id;
        // Exercise a second transactional notification destined for the admin.
        await db.query("SELECT nivaasa_notify($1,'message.received','messages',$2,'Test rollback','Test rollback')",[admin.id,m.id]);
        throw new Error('Intentional rollback');
      },'admin'),/Intentional rollback/);
      assert.ok(rolledBackId);
      assert.equal((await log(`?entity_type=messages&entity_id=${rolledBackId}`)).pagination.total,0);
      assert.equal((await notifications(ac)).unread_count,before);
      const {rows:[direct]}=await pool.query('INSERT INTO messages(name,email,message) VALUES($1,$2,$3) RETURNING id',[prefix,other.email,privateText]); messages.push(direct.id);
      assert.equal((await log(`?entity_type=messages&entity_id=${direct.id}`)).pagination.total,0);
      assert.equal((await notifications(ac)).unread_count,before);
    });
  } finally {
    try {
      // Clean up only this test's own fixtures and activity; old suites retain their audit history by design.
      await pool.query(`DELETE FROM activity_logs WHERE actor_id=ANY($1::integer[])
        OR (entity_type='messages' AND entity_id=ANY($2::integer[]))`,[users,messages]);
      await pool.query('DELETE FROM appointments WHERE consultation_id=ANY($1::integer[])',[consultations]);
      await pool.query('DELETE FROM consultations WHERE id=ANY($1::integer[])',[consultations]);
      await pool.query('DELETE FROM services WHERE id=ANY($1::integer[])',[services]);
      await pool.query('DELETE FROM messages WHERE id=ANY($1::integer[])',[messages]);
      await pool.query('DELETE FROM users WHERE id=ANY($1::integer[])',[users]);
    } finally {
      if(server) await new Promise(resolve=>server.close(resolve));
      await pool.end();
    }
  }
});
