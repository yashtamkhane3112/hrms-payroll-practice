import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  decodeToken
} from '../utils/jwt.js';

const user = { id: 42, email: 'test@hrms.local', role: 'manager' };

test('access token round-trips identity claims', () => {
  const token = generateAccessToken(user);
  const payload = verifyAccessToken(token);

  assert.equal(payload.sub, 42);
  assert.equal(payload.email, 'test@hrms.local');
  assert.equal(payload.role, 'manager');
  assert.ok(payload.exp > payload.iat, 'access token should expire in the future');
});

test('access tokens never embed an authorization snapshot', () => {
  // Permissions are resolved per request from the RBAC tables. If a permission
  // list ever leaks into the JWT again, role changes would silently stop
  // taking effect until re-login — the exact bug normalized RBAC removed.
  const payload = verifyAccessToken(generateAccessToken(user));
  assert.equal(payload.permissions, undefined);
});

test('refresh tokens are signed with a different secret than access tokens', () => {
  const refresh = generateRefreshToken(user);

  assert.throws(() => verifyAccessToken(refresh));
  const payload = verifyRefreshToken(refresh);
  assert.equal(payload.sub, 42);
  assert.equal(payload.type, 'refresh');
});

test('decodeToken exposes claims without verifying the signature', () => {
  const token = generateAccessToken(user);
  const decoded = decodeToken(token);
  assert.equal(decoded.email, 'test@hrms.local');
});
