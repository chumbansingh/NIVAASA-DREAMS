import test from 'node:test';
import assert from 'node:assert/strict';
import { requireCurrentCredential, requireBusinessAccess, safeSessionUser } from '../utils/credentialPolicy.js';
const record = {id:1, full_name:'Example', email:'user@example.test', phone:null, role:'client', is_active:true, created_at:'2026-01-01', credential_version:3, credential_valid:true, password_change_required:false, password_hash:'not-for-response', temporary_password_expires_at:'not-for-response'};

test('current credential version accepts active session and rejects old and missing versions', () => {
  assert.doesNotThrow(()=>requireCurrentCredential(record,3));
  for(const version of [2,4,undefined,null,'3',-1]) assert.throws(()=>requireCurrentCredential(record,version),{status:401});
});
test('inactive and expired accounts cannot use even a current token', () => {
  assert.throws(()=>requireCurrentCredential({...record,is_active:false},3),{status:401});
  assert.throws(()=>requireCurrentCredential({...record,credential_valid:false},3),{status:401});
  assert.throws(()=>requireCurrentCredential(null,3),{status:401});
});
test('temporary credential allows identification but not business access', () => {
  const limited={...record,password_change_required:true};
  assert.doesNotThrow(()=>requireCurrentCredential(limited,3));
  assert.throws(()=>requireBusinessAccess(safeSessionUser(limited)),{status:403});
  assert.doesNotThrow(()=>requireBusinessAccess(safeSessionUser(record)));
});
test('public session fields cannot disclose hashes or internal credential state', () => {
  const user=safeSessionUser({...record,unexpected_secret:'secret'});
  assert.deepEqual(Object.keys(user),['id','full_name','email','phone','role','is_active','created_at','password_change_required']);
  assert.equal(user.password_change_required,false);
  assert.equal(safeSessionUser({...record,password_change_required:true}).password_change_required,true);
});
