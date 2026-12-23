import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { samplePhoto } from './fixtures/profilePhoto.js';
if(process.env.DB_NAME!=='nivaasa_dreams_test')throw new Error('Set DB_NAME=nivaasa_dreams_test explicitly');
process.env.NODE_ENV='test';
const {env}=await import('../config/env.js');
if(!['localhost','127.0.0.1','::1'].includes(env.DB_HOST))throw new Error('Local test database required');
const {default:pool}=await import('../config/db.js');
const {default:app}=await import('../app.js');
const {default:bcrypt}=await import('bcrypt');
const suffix=randomUUID().replaceAll('-','');const password='Profile-test-only-password!';
const legacy=`r2-${suffix}@example.test`, changed=`ndtest+${suffix}@gmail.com`, otherEmail=`ndtest+other${suffix}@gmail.com`;
const ids=[];const messages=[];
test('R2 personal profiles, contact policy and email change',async t=>{
 let server;try{
  const hash=await bcrypt.hash(password,12);
  for(const [email,role] of [[legacy,'client'],[otherEmail,'admin']]){const {rows:[u]}=await pool.query('INSERT INTO users(full_name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id',['R2 profile test',email,hash,role]);ids.push(u.id);}
  server=app.listen(0,'127.0.0.1');await once(server,'listening');const base=`http://127.0.0.1:${server.address().port}/api`;
  async function call(path,method='GET',body,cookie){const response=await fetch(base+path,{method,headers:{Origin:env.origins[0],...(body!==undefined?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});return {response,body:await response.json()};}
  function expect(r,status){assert.equal(r.response.status,status,JSON.stringify(r.body));return r.body.data;}
  async function login(email){const r=await call('/auth/login','POST',{email,password});expect(r,200);return r.response.headers.get('set-cookie').split(';')[0];}
  const owner=await login(legacy), admin=await login(otherEmail);
  await t.test('strict public contact and account validation including direct API requests',async()=>{
    expect(await call('/auth/register','POST',{full_name:'Test',email:'apple@ggggg.com',password}),400);
    for(const invalid of [{email:'apple@ggggg.com'},{phone:'12345678901'},{phone:'+9779800000000'},{phone:'98000 00000'}])expect(await call('/messages','POST',{name:'Test',email:changed,message:'Test enquiry',...invalid}),400);
    const msg=expect(await call('/messages','POST',{name:'Test',email:changed,message:'Test enquiry',phone:'9800000000'}),201);messages.push(msg.id);
    expect(await call('/consultations','POST',{full_name:'Test',email:legacy},owner),400);
  });
  await t.test('private profile details save and reload, with no arbitrary account mutation',async()=>{
    expect(await call('/users/me'),401);
    for(const patch of [{role:'admin'},{gender:'bad'},{phone:'123456789'},{profile_photo:'data:image/svg+xml;base64,AAAA'},{email:changed}])expect(await call('/users/me','PATCH',patch,owner),400);
    const patch={full_name:'R2 updated',phone:'9800000000',gender:'female',bio:'Private profile text',location:'Biratnagar',profile_photo:samplePhoto};
    const saved=expect(await call('/users/me','PATCH',patch,owner),200).user;
    for(const [key,value] of Object.entries(patch))assert.equal(saved[key],value);
    const stored=expect(await call('/users/me','GET',undefined,owner),200).user;assert.equal(stored.profile_photo,samplePhoto);assert.equal(stored.bio,patch.bio);assert.equal(stored.id,ids[0]);
    assert.equal(expect(await call('/auth/me','GET',undefined,owner),200).user.full_name,patch.full_name);
    expect(await call(`/users/${ids[1]}`,'GET',undefined,owner),403);
    const publicFields=expect(await call(`/users/${ids[0]}`,'GET',undefined,admin),200).user;assert.ok(!Object.hasOwn(publicFields,'profile_photo')&&!Object.hasOwn(publicFields,'bio'));
    const audit=await pool.query("SELECT previous_state,current_state FROM activity_logs WHERE entity_type='users' AND entity_id=$1",[ids[0]]);assert.ok(!JSON.stringify(audit.rows).includes(patch.bio)&&!JSON.stringify(audit.rows).includes(samplePhoto));
    expect(await call('/users/me','PATCH',{profile_photo:null},owner),200);
  });
  await t.test('email change requires password, rejects duplicate address and revokes old sessions',async()=>{
    expect(await call('/users/me/email','PATCH',{email:changed,current_password:'wrong'},owner),400);
    expect(await call('/users/me/email','PATCH',{email:otherEmail,current_password:password},owner),409);
    expect(await call('/users/me/email','PATCH',{email:changed,current_password:password},owner),200);
    expect(await call('/auth/me','GET',undefined,owner),401);
    expect(await call('/auth/login','POST',{email:legacy,password}),401);
    const fresh=await login(changed);const stored=expect(await call('/users/me','GET',undefined,fresh),200).user;assert.equal(stored.id,ids[0]);assert.equal(stored.email,changed);assert.equal(stored.gender,'female');assert.equal(stored.profile_photo,null);
  });
 }finally{try{if(messages.length)await pool.query('DELETE FROM messages WHERE id=ANY($1::integer[])',[messages]);if(ids.length)await pool.query('DELETE FROM users WHERE id=ANY($1::integer[])',[ids]);}finally{if(server)await new Promise(resolve=>server.close(resolve));await pool.end();}}
});
