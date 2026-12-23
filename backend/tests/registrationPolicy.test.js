import test from 'node:test';
import assert from 'node:assert/strict';
import { registerSchema, loginSchema } from '../validators/authValidator.js';
import { createEngineerSchema } from '../validators/engineerValidator.js';

const account = { full_name: 'Test Client', email: 'client@example.com', password: 'A-strong-test-password' };

test('new accounts reject malformed email and known email-provider typos', () => {
  for (const email of ['abc', 'abc@', 'abc@@gmail.com', 'abc@gmail', 'abc@gml.com', 'abc@GMIL.com', 'abc@gmail.con', 'abc@outlok.com', 'abc@hotmial.com']) {
    const result = registerSchema.safeParse({ ...account, email });
    assert.equal(result.success, false, email);
  }
  assert.match(registerSchema.safeParse({ ...account, email: 'abc@gmil.com' }).error.issues[0].message, /gmail\.com/);
});

test('valid corporate addresses and plus addressing remain supported; no silent correction', () => {
  for (const email of ['first.last+project@gmail.com', 'engineer@nivaasa.com.np', 'client@example.org', 'staff@subdomain.example.com']) {
    assert.equal(registerSchema.parse({ ...account, email }).email, email);
  }
  assert.equal(registerSchema.parse({ ...account, email: '  TEST@EXAMPLE.ORG  ' }).email, 'test@example.org');
  // Existing users with an address now classified as a likely typo can still sign in.
  assert.equal(loginSchema.safeParse({ email: 'legacy@gmil.com', password: account.password }).success, true);
});

test('phone and name validation apply consistently to client registration and engineer creation', () => {
  for (const input of [{ phone: '1------' }, { phone: '123456' }, { phone: 'abc1234567' }, { full_name: 'A\u0000B' }, { full_name: 'A\nB' }]) {
    assert.equal(registerSchema.safeParse({ ...account, ...input }).success, false);
    assert.equal(createEngineerSchema.safeParse({ ...account, ...input, discipline: 'Civil Engineering' }).success, false);
  }
  assert.equal(registerSchema.safeParse({ ...account, phone: '+977 9800000000' }).success, true);
  assert.equal(createEngineerSchema.safeParse({ ...account, email: 'engineer@gml.com', discipline: 'Civil Engineering' }).success, false);
});
