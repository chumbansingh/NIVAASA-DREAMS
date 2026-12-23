import test from 'node:test';
import assert from 'node:assert/strict';
import { business, queryPath, consultationPayload, messagePayload, nepalDate, nepalTime, appointmentLabel, safeImage, allServices } from '../src/services/businessApi.js';
const envelope = (data, status=200) => new Response(JSON.stringify({success:status<400,message:status<400?'OK':'Request failed',data}),{status});
const paging = {page:1,limit:10,total:1,total_pages:1};
test('public services and projects use actual list paths, encode filters, preserve pagination',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async(url,opts)=>{assert.equal(opts.credentials,'include');const path=new URL(url,'http://localhost');if(path.pathname==='/api/services'){assert.equal(path.searchParams.get('search'),'RCC & design');return envelope({services:[{id:1,title:'Design'}],pagination:paging});}assert.equal(path.pathname,'/api/projects');assert.equal(path.searchParams.get('category'),'Residential');assert.equal(path.searchParams.get('status'),'ongoing');assert.equal(path.searchParams.get('page'),'2');return envelope({projects:[],pagination:{...paging,page:2}});});
  assert.equal((await business.services({search:'RCC & design',page:1})).services[0].id,1);
  assert.equal((await business.projects({category:'Residential',status:'ongoing',page:2})).pagination.page,2);assert.equal(mock.mock.callCount(),2);assert.equal(queryPath('/projects',{search:'',status:null,page:1}),'/projects?page=1');
});
test('consultation service selection traverses pages and deduplicates records',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async url=>{const page=Number(new URL(url,'http://localhost').searchParams.get('page'));return envelope({services:page===1?[{id:1}]:[{id:1},{id:2}],pagination:{total_pages:2}});});
  assert.deepEqual(await allServices(),[{id:1},{id:2}]);assert.equal(mock.mock.callCount(),2);
});
test('project details uses published detail route and preserves gallery',async t=>{
  t.mock.method(globalThis,'fetch',async url=>{assert.equal(url,'/api/projects/7');return envelope({id:7,images:['/images/example.jpg']});});assert.deepEqual((await business.project(7)).images,['/images/example.jpg']);await assert.rejects(business.project('../users/me'),error=>error.status===400);
});
test('consultation body matches backend schema, binds signed-in email and uses nullable fields',async t=>{
  const input=consultationPayload({full_name:' Client ',email:'other@example.com',phone:' ',service_id:'12',project_type:' House ',location:'Morang',budget_range:'',preferred_date:'2027-01-01',message:' Plans '},{email:'CLIENT@example.com',role:'client'});
  const expected={full_name:'Client',email:'client@example.com',phone:null,service_id:12,project_type:'House',location:'Morang',budget_range:null,preferred_date:'2027-01-01',message:'Plans'};assert.deepEqual(input,expected);
  t.mock.method(globalThis,'fetch',async(url,opts)=>{assert.equal(url,'/api/consultations');assert.equal(opts.method,'POST');assert.deepEqual(JSON.parse(opts.body),expected);return envelope({id:18,status:'pending'},201);});assert.equal((await business.consultation(input)).status,'pending');
});
test('consultations require a client or admin account; public contact remains available',async t=>{
  assert.throws(()=>consultationPayload({full_name:'Guest',email:'GUEST@example.com',service_id:''}), {status:401});
  assert.throws(()=>consultationPayload({full_name:'Engineer'}, {role:'engineer',email:'engineer@example.com'}), {status:401});
  const input=messagePayload({name:' Guest ',email:'GUEST@example.com',phone:'',subject:'',message:' Hello '});assert.deepEqual(input,{name:'Guest',email:'guest@example.com',phone:null,subject:null,message:'Hello'});
  t.mock.method(globalThis,'fetch',async(url,opts)=>{assert.equal(url,'/api/messages');assert.equal(opts.method,'POST');assert.deepEqual(JSON.parse(opts.body),input);return envelope({id:9,created_at:'2026-12-22T00:00:00Z'},201);});assert.equal((await business.message(input)).id,9);
});
test('client history requests use own-record endpoints, not admin endpoints',async t=>{
  t.mock.method(globalThis,'fetch',async url=>{const path=new URL(url,'http://localhost');assert.equal(path.searchParams.get('limit'),'10');if(path.pathname==='/api/consultations/me')return envelope({consultations:[{id:1,status:'pending'}],pagination:paging});assert.equal(path.pathname,'/api/appointments/me');assert.equal(path.searchParams.get('status'),'confirmed');return envelope({appointments:[{id:2,assignment_status:'accepted',status:'confirmed'}],pagination:paging});});assert.equal((await business.consultations({limit:10})).consultations[0].status,'pending');assert.equal((await business.appointments({limit:10,status:'confirmed'})).appointments[0].assignment_status,'accepted');
});
test('notification mutations use owner endpoints and mark-all has no body',async t=>{
  const calls=[];t.mock.method(globalThis,'fetch',async(url,opts)=>{calls.push([url,opts.method,opts.body]);return envelope(opts.method==='GET'?{notifications:[],unread_count:4,pagination:paging}:{updated:4});});
  assert.equal((await business.notifications({status:'unread',page:1,limit:10})).unread_count,4);await business.notificationRead(2,true);await business.notificationRead(2,false);await business.notificationsReadAll();assert.deepEqual(calls,[['/api/notifications?status=unread&page=1&limit=10','GET',undefined],['/api/notifications/2/read','PATCH','{"is_read":true}'],['/api/notifications/2/read','PATCH','{"is_read":false}'],['/api/notifications/read-all','PATCH',undefined]]);
});
test('profile read and edit preserve user envelope and use existing PATCH contract',async t=>{
  const user={id:3,role:'client',full_name:'New name',phone:null};t.mock.method(globalThis,'fetch',async(url,opts)=>{assert.equal(url,'/api/users/me');if(opts.method==='PATCH')assert.deepEqual(JSON.parse(opts.body),{full_name:'New name',phone:null});return envelope({user});});assert.deepEqual((await business.profile()).user,user);assert.deepEqual((await business.updateProfile({full_name:'New name',phone:null})).user,user);
});
test('Nepal date and appointment labels respect day rollover and rejected assignment state',()=>{
  assert.equal(nepalDate(new Date('2026-12-21T18:15:00Z')),'2026-12-22');assert.equal(nepalDate(new Date('2026-12-21T18:14:59Z')),'2026-12-21');assert.match(nepalTime('2026-12-22T04:15:00Z'),/10:00/);assert.equal(appointmentLabel({status:'scheduled',assignment_status:'rejected'}),'Awaiting reassignment');assert.equal(appointmentLabel({status:'cancelled',assignment_status:'rejected'}),'cancelled');assert.equal(appointmentLabel({status:'scheduled',assignment_status:'pending'}),'Awaiting engineer');
});
test('image source policy accepts only backend-approved URLs',()=>{
  for(const value of ['javascript:alert(1)','//evil.test/a','/images/../a.jpg','http://example.com/a.jpg','https://user:pass@example.com/a.jpg','data:image/png;base64,a'])assert.equal(safeImage(value),null);assert.equal(safeImage('/images/project-1.jpg'),'/images/project-1.jpg');assert.equal(safeImage('https://example.com/a.jpg'),'https://example.com/a.jpg');
});
test('failed business mutation propagates API error and never invents a receipt',async t=>{
  t.mock.method(globalThis,'fetch',async()=>envelope(null,409));await assert.rejects(business.consultation({}),error=>error.status===409);await assert.rejects(business.notificationRead(1,true),error=>error.status===409);
});
