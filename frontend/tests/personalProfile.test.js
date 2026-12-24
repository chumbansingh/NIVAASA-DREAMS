import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { profilePayload, emailPayload } from '../src/services/profileApi.js';
import { business, messagePayload, consultationPayload } from '../src/services/businessApi.js';
import { updateProfileSchema, changeEmailSchema } from '../../backend/validators/userValidator.js';
import { samplePhoto } from '../../backend/tests/fixtures/profilePhoto.js';
import { pageMetadata } from '../src/services/pageMetadata.js';
import { postAuthPath } from '../src/context/roleRoutes.js';
const values={full_name:' Test Person ',phone:'9800000000',gender:'female',bio:' A short bio ',location:' Biratnagar ',profile_photo:samplePhoto};
test('profile payload matches backend schema and clears optional values explicitly',()=>{
 const payload=profilePayload(values);assert.deepEqual(updateProfileSchema.parse(payload),payload);assert.equal(payload.full_name,'Test Person');assert.equal(payload.bio,'A short bio');
 assert.deepEqual(profilePayload({...values,phone:'',gender:'',bio:'',location:'',profile_photo:null}),{full_name:'Test Person',phone:null,gender:null,bio:null,location:null,profile_photo:null});
 for(const phone of ['123456789','12345678901','+9779800000000','98000 00000'])assert.throws(()=>profilePayload({...values,phone}),/10 digits/);
});
test('email update has a separate reauthentication contract and uses the existing account API',async t=>{
 const input=emailPayload(' Test.Person@GMAIL.COM ','test-password');assert.deepEqual(changeEmailSchema.parse(input),input);
 t.mock.method(globalThis,'fetch',async(url,opts)=>{assert.equal(url,'/api/users/me/email');assert.equal(opts.method,'PATCH');assert.equal(opts.credentials,'include');assert.deepEqual(JSON.parse(opts.body),input);return new Response(JSON.stringify({success:true,message:'OK',data:null}));});
 assert.equal(await business.changeEmail(input),null);assert.throws(()=>emailPayload('apple@ggggg.com','pw'),/@gmail.com/);
});
test('contact and consultation reject invalid emails or phone numbers before fetching',()=>{
 const message={name:'Test',message:'Hello',email:'test.person@gmail.com',phone:'9800000000'};
 assert.throws(()=>messagePayload({...message,email:'apple@ggggg.com'}),/@gmail.com/);
 assert.throws(()=>messagePayload({...message,phone:'+9779800000000'}),/10 digits/);
 assert.throws(()=>consultationPayload({full_name:'Test',phone:'123456789'},{email:message.email,role:'client'}),/10 digits/);
 assert.throws(()=>consultationPayload({full_name:'Test',phone:''},{email:'apple@ggggg.com',role:'client'}),/@gmail.com/);
});
test('all roles can open the private profile route and resume it after signing in',()=>{
 assert.equal(pageMetadata('/account/profile').indexable,false);
 for(const role of ['client','engineer','admin'])assert.equal(postAuthPath({role},'/account/profile'),'/account/profile');
 assert.equal(postAuthPath({role:'client',password_change_required:true},'/account/profile'),'/change-password');
 const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8');assert.match(app,/path="\/account\/profile" element=\{<ProtectedRoute><PersonalProfilePage/);
});
