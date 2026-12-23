import test from 'node:test';
import assert from 'node:assert/strict';
import { configureDeployment, apiTransportGuard, listenHost, validateProductionDatabase, readinessHandler } from '../config/deployment.js';
import { checkSchema } from '../config/schemaCheck.js';

test('production trusts loopback only and never exposes a public Node listener', () => {
  let value;
  const app = { set(key, v) { assert.equal(key, 'trust proxy'); value = v; } };
  configureDeployment(app, true); assert.equal(value, 'loopback');
  configureDeployment(app, false); assert.equal(value, false);
  assert.equal(listenHost(true), '127.0.0.1');
  assert.equal(listenHost(false), undefined);
});
test('production API rejects insecure requests but development does not', () => {
  const makeError = (status, message) => ({status, message});
  for (const [prod, secure, expected] of [[true,false,400],[true,true,undefined],[false,false,undefined]]) {
    let calls = 0;
    apiTransportGuard(prod, makeError)({secure}, {}, error => {calls++; assert.equal(error?.status, expected);});
    assert.equal(calls, 1);
  }
});
test('remote production database requires verified TLS', () => {
  assert.throws(() => validateProductionDatabase({production:true,DB_HOST:'db.example.invalid',DB_SSL:'false'}), /requires DB_SSL/);
  for (const cfg of [{production:true,DB_HOST:'127.0.0.1',DB_SSL:'false'},{production:true,DB_HOST:'db.example.invalid',DB_SSL:'true'},{production:false,DB_HOST:'db',DB_SSL:'false'}]) assert.doesNotThrow(() => validateProductionDatabase(cfg));
});
test('readiness reports only generic success or failure', async () => {
  const success = (res, data) => { assert.deepEqual(data, {status:'ready'}); return 'ok'; };
  const makeError = (status, message) => ({status,message});
  assert.equal(await readinessHandler({query:async sql=>assert.equal(sql,'SELECT 1')},success,makeError)({}, {}, () => assert.fail()), 'ok');
  await readinessHandler({query:async()=>{throw new Error('private database details');}},success,makeError)({}, {}, error => assert.deepEqual(error,{status:503,message:'Service temporarily unavailable'}));
});
test('schema prerequisite check rejects missing objects', async () => {
  const db = rows => ({query:async sql=>{assert.match(sql,/audit_messages/);return {rows};}});
  await checkSchema(db([{base_schema:true,migration_001:true,migration_002:true,migration_003:true,migration_004:true,migration_005:true}]));
  await assert.rejects(checkSchema(db([{base_schema:true,migration_003:false}])), /migration_003/);
});
