import test from 'node:test';
import assert from 'node:assert/strict';
import { passwordPayload, security } from '../src/services/securityApi.js';
import { passwordChangeSchema, adminPasswordResetSchema } from '../../backend/validators/authValidator.js';
import { pageMetadata } from '../src/services/pageMetadata.js';
import { readFileSync } from 'node:fs';

test('password payload matches backend schema and enforces byte limit, confirmation and difference', () => {
  const old = 'old-password-123'; const next = 'new-password-456';
  assert.deepEqual(passwordChangeSchema.parse(passwordPayload(old,next,next)),{current_password:old,new_password:next});
  assert.throws(()=>passwordPayload(old,next,'mismatch'));
  assert.throws(()=>passwordPayload(old,old,old));
  assert.throws(()=>passwordPayload(old,'short','short'));
  assert.throws(()=>passwordPayload(old,'😀'.repeat(19),'😀'.repeat(19)));
  assert.equal(passwordChangeSchema.safeParse({current_password:old,new_password:old}).success,false);
  assert.equal(adminPasswordResetSchema.safeParse({admin_password:old,role:'admin'}).success,false);
});

test('credential API uses correct endpoints, cookie credentials, and validated payloads', async () => {
  const original=globalThis.fetch; const calls=[];
  globalThis.fetch=async (url, options)=>{ calls.push({url,options}); return new Response(JSON.stringify({success:true,message:'OK',data:null}),{status:200}); };
  try {
    await security.changePassword(passwordPayload('old-password-123','new-password-456','new-password-456'));
    await security.resetPassword(7,'admin-password-123');
    assert.equal(calls[0].url,'/api/auth/password'); assert.equal(calls[0].options.method,'PATCH');
    assert.ok(passwordChangeSchema.safeParse(JSON.parse(calls[0].options.body)).success);
    assert.equal(calls[1].url,'/api/users/7/password-reset'); assert.equal(calls[1].options.method,'POST');
    assert.ok(adminPasswordResetSchema.safeParse(JSON.parse(calls[1].options.body)).success);
    assert.ok(calls.every(c=>c.options.credentials==='include'));
    assert.throws(()=>security.resetPassword('7','admin-password-123'));
  } finally {globalThis.fetch=original;}
});

test('password-change route is private and forced setup is guarded', () => {
  assert.equal(pageMetadata('/change-password').indexable,false);
  assert.match(pageMetadata('/change-password').title,/Change Password/);
  const route=readFileSync(new URL('../src/components/ProtectedRoute.jsx',import.meta.url),'utf8');
  assert.match(route,/user\.password_change_required && !allowPasswordChange/);
  const app=readFileSync(new URL('../src/App.jsx',import.meta.url),'utf8');
  assert.match(app,/<ProtectedRoute allowPasswordChange><ChangePassword/);
});
