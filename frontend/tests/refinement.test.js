import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registrationEmailIssue } from '../src/services/registrationEmailPolicy.js';
import { registrationEmailIssue as serverEmailIssue } from '../../backend/validators/registrationEmailPolicy.js';
import { postAuthPath } from '../src/context/roleRoutes.js';
import api from '../src/services/api.js';

const source = name => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
test('client and server use identical targeted typo suggestions', () => {
  for (const email of ['A@GML.COM','a@gmil.com','a@gmail.con','a@outlok.com','a@company.com.np','a@gmail.com','a@gml.org','a@example.org']) {
    assert.equal(registrationEmailIssue(email), serverEmailIssue(email));
  }
  assert.match(registrationEmailIssue('someone@gmil.com'), /gmail\.com/);
  assert.equal(registrationEmailIssue('person@company.com.np'), null);
});

test('authentication continues only to a validated internal consultation location', () => {
  assert.equal(postAuthPath({role:'client'},'/consultation'),'/consultation');
  assert.equal(postAuthPath({role:'client'},'/consultation?service_id=7'),'/consultation?service_id=7');
  assert.equal(postAuthPath({role:'admin'},'/consultation?service_id=7'),'/consultation?service_id=7');
  for (const path of ['https://evil.example','//evil.example','/admin/dashboard','/consultation?service_id=0','/consultation?service_id=2147483648','/consultation?service_id=7&return=https://evil.example',null,{}]) {
    assert.equal(postAuthPath({role:'client'},path),'/profile');
  }
  assert.equal(postAuthPath({role:'engineer'},'/consultation'),'/engineer/dashboard');
  assert.equal(postAuthPath({role:'client',password_change_required:true},'/consultation'),'/change-password');
});

test('consultation route uses the actual protected-route wrapper', () => {
  assert.match(source('App.jsx'), /path="\/consultation" element=\{<ProtectedRoute roles=\{\['client', 'admin'\]\}><Consultation \/><\/ProtectedRoute>\}/);
  assert.match(source('components/ProtectedRoute.jsx'), /from: location\.pathname \+ location\.search/);
});

test('password inputs share one accessible visibility component', () => {
  const password = source('components/PasswordField.jsx');
  assert.match(password,/type="button"/);
  assert.match(password,/aria-controls=\{id\}/);
  assert.match(password,/htmlFor=\{id\}/);
  assert.match(password,/type=\{visible \? 'text' : 'password'\}/);
  for (const file of ['components/AuthForm.jsx','pages/ChangePassword.jsx','components/AccountRecovery.jsx','components/StaffUI.jsx']) assert.match(source(file), /<PasswordField/);
});

test('ambiguous network failure for a mutation never suggests blind resubmission', async t => {
  t.mock.method(globalThis,'fetch',async()=>{throw new TypeError('Network error');});
  await assert.rejects(api.post('/consultations', {}), /Check whether the action succeeded/);
  await assert.rejects(api.get('/health'), /Please try again/);
});
