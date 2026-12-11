import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../utils/passwords.js';

test('hashPassword never stores the plain password', () => {
  const stored = hashPassword('secret123');
  assert.notEqual(stored, 'secret123');
  assert.equal(stored.includes('secret123'), false);
  assert.match(stored, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
});

test('verifyPassword accepts the right password and rejects wrong ones', () => {
  const stored = hashPassword('correct horse');
  assert.equal(verifyPassword('correct horse', stored), true);
  assert.equal(verifyPassword('wrong horse', stored), false);
});

test('two hashes of the same password differ (random salt)', () => {
  assert.notEqual(hashPassword('same-password'), hashPassword('same-password'));
});

test('verifyPassword rejects malformed stored values', () => {
  assert.equal(verifyPassword('anything', ''), false);
  assert.equal(verifyPassword('anything', 'no-colon-here'), false);
  assert.equal(verifyPassword('anything', undefined), false);
});
