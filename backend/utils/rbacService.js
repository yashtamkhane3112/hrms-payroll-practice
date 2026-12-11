// CONCEPT: Permission Resolution Service (the heart of normalized RBAC)
// What it does: Given a userId, walks the join tables to produce:
//   - the list of role names the user has (e.g. ["admin"])
//   - the list of permission keys those roles grant (e.g. ["employee:view", ...])
// Why we use it: Before normalization, permissions lived inside the user record
// AND were baked into the JWT — changing a role's permissions did nothing until
// every user re-logged in. Now permissions are DATA, resolved fresh per request:
// grant "department:view" to the manager role and every manager gains it on
// their very next API call. This is the difference between identity stored in
// a token vs. authorization resolved server-side (a real production pattern —
// Google/Zanzibar, GitHub's permission checks, etc. all resolve at request time).
//
// PRODUCTION vs JSON FILES:
// In PostgreSQL this is two joins:
//   SELECT p.key FROM user_roles ur
//   JOIN role_permissions rp ON rp.role_id = ur.role_id
//   JOIN permissions p ON p.id = rp.permission_id
//   WHERE ur.user_id = $1;
// Here we emulate the joins by hand over four JSON files.

import { readData } from './dataStore.js';

export async function resolveUserAccess(userId) {
  const [roles, permissions, userRoles, rolePermissions] = await Promise.all([
    readData('roles'),
    readData('permissions'),
    readData('user_roles'),
    readData('role_permissions')
  ]);

  // Join 1: user -> role ids (a user could hold several roles; we support that
  // even though the seed assigns one each — the data model doesn't restrict it).
  const roleIds = userRoles.filter(ur => ur.userId === userId).map(ur => ur.roleId);
  const userRolesResolved = roles
    .filter(r => roleIds.includes(r.id))
    .map(r => r.name);

  // Join 2: role ids -> permission ids -> permission keys.
  // A Set dedupes permissions granted by multiple roles.
  const grantedPermissionIds = new Set(
    rolePermissions
      .filter(rp => roleIds.includes(rp.roleId))
      .map(rp => rp.permissionId)
  );
  const userPermissions = permissions
    .filter(p => grantedPermissionIds.has(p.id))
    .map(p => p.key);

  return { roles: userRolesResolved, permissions: userPermissions };
}

// CONCEPT: Single-user fast path used by request middleware.
// Same resolution, but returns the shape the rest of the app already expects:
// { sub, email, role, permissions } so routes/middleware need no changes.
export async function buildRequestUser(tokenPayload) {
  const { roles, permissions } = await resolveUserAccess(tokenPayload.sub);
  return {
    sub: tokenPayload.sub,
    email: tokenPayload.email,
    // "role" is kept for requireRole() and the UI badge. With multiple roles we
    // expose the first; a full multi-role UI is out of scope for this phase.
    role: roles[0] ?? null,
    permissions,
    roles
  };
}
