import test from 'node:test';
import assert from 'node:assert/strict';
import { requirePermission, requireScopedPermission } from '../middleware/rbac.js';

function mockResponse() {
  const res = { statusCode: 200, body: null };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (payload) => {
    res.body = payload;
    return res;
  };
  return res;
}

function runMiddleware(middleware, req) {
  return new Promise((resolve) => {
    const res = mockResponse();
    let nextCalled = false;
    // Awaiting the middleware works for both the synchronous requirePermission
    // and the asynchronous requireScopedPermission (which reads users.json).
    // The middleware returns after it has either called next() or written a
    // response, so there is no race with a timer.
    Promise.resolve(middleware(req, res, () => {
      nextCalled = true;
    })).then(() => resolve({ next: nextCalled, res }));
  });
}

test('requirePermission rejects unauthenticated requests with 401', async () => {
  const { res } = await runMiddleware(requirePermission('employee:view'), {});
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.error.code, 'UNAUTHORIZED');
});

test('requirePermission accepts an exact grant', async () => {
  const req = { user: { permissions: ['employee:view'] } };
  const { next, res } = await runMiddleware(requirePermission('employee:view'), req);
  assert.equal(next, true);
  assert.equal(res.statusCode, 200);
});

test('requirePermission accepts a resource wildcard', async () => {
  const req = { user: { permissions: ['employee:*'] } };
  const { next } = await runMiddleware(requirePermission('employee:delete'), req);
  assert.equal(next, true);
});

test('requirePermission rejects a missing grant with 403', async () => {
  const req = { user: { permissions: ['attendance:view'] } };
  const { next, res } = await runMiddleware(requirePermission('employee:view'), req);
  assert.equal(next, false);
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.error.code, 'FORBIDDEN');
});

test('requireScopedPermission allows full access without setting a scope', async () => {
  const req = { user: { sub: 2, permissions: ['leave:view'] } };
  const { next, res } = await runMiddleware(requireScopedPermission('leave:view'), req);
  assert.equal(next, true);
  assert.equal(req.ownScope, undefined);
  assert.equal(res.statusCode, 200);
});

test('requireScopedPermission derives ownScope from the users table', async () => {
  // Seed user 3 is the employee account linked to employeeId 1.
  const req = { user: { sub: 3, permissions: ['leave:view:own'] } };
  const { next } = await runMiddleware(requireScopedPermission('leave:view'), req);
  assert.equal(next, true);
  assert.deepEqual(req.ownScope, { employeeId: 1 });
});

test('requireScopedPermission fails closed when the account has no employee link', async () => {
  // Seed user 1 (admin) has employeeId null. Granting it an ":own" permission
  // must not leak the whole table — it returns NO_OWNED_RECORD.
  const req = { user: { sub: 1, permissions: ['leave:view:own'] } };
  const { next, res } = await runMiddleware(requireScopedPermission('leave:view'), req);
  assert.equal(next, false);
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.error.code, 'NO_OWNED_RECORD');
});

test('requireScopedPermission rejects users with neither variant', async () => {
  const req = { user: { sub: 3, permissions: [] } };
  const { next, res } = await runMiddleware(requireScopedPermission('leave:view'), req);
  assert.equal(next, false);
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.error.code, 'FORBIDDEN');
});
