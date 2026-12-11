import test from 'node:test';
import assert from 'node:assert/strict';
import { readData, getNextId } from '../utils/dataStore.js';
import { resolveUserAccess, buildRequestUser } from '../utils/rbacService.js';

test('getNextId starts at 1 and increments past the highest id', () => {
  assert.equal(getNextId([]), 1);
  assert.equal(getNextId([{ id: 4 }, { id: 9 }]), 10);
});

test('resolveUserAccess joins the four RBAC tables for the admin account', async () => {
  const access = await resolveUserAccess(1);
  assert.ok(access.roles.includes('admin'));
  assert.ok(access.permissions.includes('user:manage'));
  assert.ok(access.permissions.includes('employee:view'));
});

test('resolveUserAccess keeps the employee scoped to :own permissions', async () => {
  const access = await resolveUserAccess(3);
  assert.ok(access.roles.includes('employee'));
  assert.ok(access.permissions.includes('leave:view:own'));
  assert.ok(!access.permissions.includes('leave:view'));
});

test('every resolved permission exists in permissions.json', async () => {
  const permissions = await readData('permissions');
  const known = new Set(permissions.map((p) => p.key));

  for (const userId of [1, 2, 3]) {
    const access = await resolveUserAccess(userId);
    for (const key of access.permissions) {
      assert.ok(known.has(key), `unknown permission "${key}" for user ${userId}`);
    }
  }
});

test('buildRequestUser produces the shape middleware expects', async () => {
  const user = await buildRequestUser({ sub: 2, email: 'manager@hrms.local' });
  assert.equal(user.sub, 2);
  assert.equal(user.email, 'manager@hrms.local');
  assert.equal(user.role, 'manager');
  assert.ok(Array.isArray(user.roles));
  assert.ok(Array.isArray(user.permissions));
});

test('join tables contain no dangling references', async () => {
  const [roles, permissions, userRoles, rolePermissions] = await Promise.all([
    readData('roles'),
    readData('permissions'),
    readData('user_roles'),
    readData('role_permissions')
  ]);

  const roleIds = new Set(roles.map((r) => r.id));
  const permissionIds = new Set(permissions.map((p) => p.id));

  for (const link of userRoles) {
    assert.ok(roleIds.has(link.roleId), `user_roles -> missing role ${link.roleId}`);
  }
  for (const link of rolePermissions) {
    assert.ok(roleIds.has(link.roleId), `role_permissions -> missing role ${link.roleId}`);
    assert.ok(permissionIds.has(link.permissionId), `role_permissions -> missing permission ${link.permissionId}`);
  }

  const permissionKeys = permissions.map((p) => p.key);
  assert.equal(new Set(permissionKeys).size, permissionKeys.length, 'permission keys must be unique');
});
