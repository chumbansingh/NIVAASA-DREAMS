import test from 'node:test';
import assert from 'node:assert/strict';
import { registerSchema, loginSchema } from '../validators/authValidator.js';
import { createEngineerSchema } from '../validators/engineerValidator.js';

const account = { full_name: 'Test Client', email: 'client@gmail.com', password: 'A-strong-test-password' };

test('new accounts reject malformed email and known email-provider typos', () => {
  for (const email of ['abc', 'abc@', 'abc@@gmail.com', 'abc@gmail', 'abc@gml.com', 'abc@GMIL.com', 'abc@gmail.con', 'abc@outlok.com', 'abc@hotmial.com']) {
    const result = registerSchema.safeParse({ ...account, email });
    assert.equal(result.success, false, email);
  }
  assert.match(registerSchema.safeParse({ ...account, email: 'abc@gmil.com' }).error.issues[0].message, /gmail\.com/);
});

test('only Gmail format is accepted for new accounts; legacy login remains possible', () => {
  for (const email of ['first.last+project@gmail.com', 'client@gmail.com']) assert.equal(registerSchema.parse({...account,email}).email,email);
  for (const email of ['apple@ggggg.com','engineer@nivaasa.com.np','client@example.org','user@gmail.com.evil.org','bad..name@gmail.com']) assert.equal(registerSchema.safeParse({...account,email}).success,false);
  assert.equal(registerSchema.parse({...account,email:'  TEST@GMAIL.COM  '}).email,'test@gmail.com');
  assert.equal(loginSchema.safeParse({email:'legacy@gmil.com',password:account.password}).success,true);
});

test('phone and name validation apply consistently to client registration and engineer creation', () => {
  for (const input of [{ phone: '1------' }, { phone: '123456' }, { phone: 'abc1234567' }, { full_name: 'A\u0000B' }, { full_name: 'A\nB' }]) {
    assert.equal(registerSchema.safeParse({ ...account, ...input }).success, false);
    assert.equal(createEngineerSchema.safeParse({ ...account, ...input, discipline: 'Civil Engineering' }).success, false);
  }
  assert.equal(registerSchema.safeParse({ ...account, phone: '9800000000' }).success, true);
  assert.equal(createEngineerSchema.safeParse({ ...account, email: 'engineer@gml.com', discipline: 'Civil Engineering' }).success, false);
});
