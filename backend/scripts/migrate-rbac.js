// CONCEPT: Normalization Migration (1NF -> 3NF for auth data)
// What it does: Extracts the hardcoded `role` string and `permissions` array out of
// each user record into five normalized tables:
//   roles.json            { id, name, description }
//   permissions.json      { id, key, description }
//   user_roles.json       { userId, roleId }        <- join table (many-to-many)
//   role_permissions.json { roleId, permissionId }  <- join table (many-to-many)
//   users.json            { id, email, password, name }  (role/permissions REMOVED)
// Why we use it: This is the "foreign key" lesson from the departments migration,
// applied to auth. Before: granting one more permission to every manager meant
// editing every manager record. After: one row in role_permissions.
// In PostgreSQL these would be real tables with FOREIGN KEY constraints and
// ON DELETE rules; JSON files give us the shape but not the enforcement, so
// routes must do the integrity checks themselves.

import fs from 'fs/promises';
import path from 'path';

const DATA_DIR = path.resolve('data');
const BACKUP_DIR = path.resolve('backups');

async function readJson(filename) {
  const content = await fs.readFile(path.join(DATA_DIR, filename), 'utf-8');
  return JSON.parse(content);
}

async function main() {
  const users = await readJson('users.json');

  // CONCEPT: Idempotency
  // If users.json no longer carries a `permissions` field, the migration has
  // already run (or the data was reset into normalized form). Do nothing.
  const alreadyMigrated = users.every(u => u.permissions === undefined && u.role === undefined);
  if (alreadyMigrated) {
    console.log(`All ${users.length} users already normalized. Nothing to do.`);
    return;
  }

  // CONCEPT: Distinct value extraction (the first step of any normalization)
  // Collect every unique permission key used across all users, and every unique
  // role name, assigning stable ids. Sorted for deterministic output.
  const permissionKeys = [...new Set(users.flatMap(u => u.permissions))].sort();
  const roleNames = [...new Set(users.map(u => u.role))].sort();

  const permissions = permissionKeys.map((key, i) => ({
    id: i + 1,
    key,
    description: key // human-readable description filled from catalog below
  }));

  const roleDescriptions = {
    admin: 'Full administrative access to all HRMS resources',
    manager: 'Team-facing access: view employees, manage leave approvals, view attendance',
    employee: 'Self-service access: own profile, own leave, own attendance'
  };
  const roles = roleNames.map((name, i) => ({
    id: i + 1,
    name,
    description: roleDescriptions[name] ?? `Role: ${name}`
  }));

  // Join tables: one row per (user, role) and per (role, permission).
  const userRoles = [];
  const rolePermissions = [];
  const roleIdByName = new Map(roles.map(r => [r.name, r.id]));
  const permissionIdByKey = new Map(permissions.map(p => [p.key, p.id]));

  for (const user of users) {
    const roleId = roleIdByName.get(user.role);
    if (roleId === undefined) {
      console.error(`User #${user.id} has unknown role "${user.role}" — aborting.`);
      process.exit(1);
    }
    if (!userRoles.some(ur => ur.userId === user.id && ur.roleId === roleId)) {
      userRoles.push({ userId: user.id, roleId });
    }
    for (const key of user.permissions) {
      const permissionId = permissionIdByKey.get(key);
      if (permissionId === undefined) {
        console.error(`User #${user.id} has unknown permission "${key}" — aborting.`);
        process.exit(1);
      }
      const row = { roleId, permissionId };
      // Dedupe: two users with the same role produce the same (roleId, permissionId).
      if (!rolePermissions.some(rp => rp.roleId === roleId && rp.permissionId === permissionId)) {
        rolePermissions.push(row);
      }
    }
  }

  const migratedUsers = users.map(({ role, permissions: _p, ...rest }) => rest);

  // Validate-all-then-write: nothing is written until every transformation above
  // succeeded (the process.exit(1) paths guarantee that).

  await fs.mkdir(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(BACKUP_DIR, `users-backup-${stamp}.json`);
  await fs.writeFile(backupPath, JSON.stringify(users, null, 2), 'utf-8');
  console.log(`Backup written: ${backupPath}`);

  await fs.writeFile(path.join(DATA_DIR, 'roles.json'), JSON.stringify(roles, null, 2), 'utf-8');
  await fs.writeFile(path.join(DATA_DIR, 'permissions.json'), JSON.stringify(permissions, null, 2), 'utf-8');
  await fs.writeFile(path.join(DATA_DIR, 'user_roles.json'), JSON.stringify(userRoles, null, 2), 'utf-8');
  await fs.writeFile(path.join(DATA_DIR, 'role_permissions.json'), JSON.stringify(rolePermissions, null, 2), 'utf-8');
  await fs.writeFile(path.join(DATA_DIR, 'users.json'), JSON.stringify(migratedUsers, null, 2), 'utf-8');

  // Post-write verification: re-read from disk and replay the resolution for
  // every user. If the resolved set doesn't match the original hardcoded list,
  // the migration changed behavior — fail loudly.
  const [vRoles, vPermissions, vUserRoles, vRolePerms] = await Promise.all([
    readJson('roles.json'), readJson('permissions.json'),
    readJson('user_roles.json'), readJson('role_permissions.json')
  ]);
  const permsById = new Map(vPermissions.map(p => [p.id, p.key]));
  const rolePermsByRole = new Map();
  for (const rp of vRolePerms) {
    if (!rolePermsByRole.has(rp.roleId)) rolePermsByRole.set(rp.roleId, []);
    rolePermsByRole.get(rp.roleId).push(permsById.get(rp.permissionId));
  }
  const roleNameById = new Map(vRoles.map(r => [r.id, r.name]));

  let ok = true;
  for (const original of users) {
    const assignedRoleIds = vUserRoles.filter(ur => ur.userId === original.id).map(ur => ur.roleId);
    const resolvedRole = roleNameById.get(assignedRoleIds[0]);
    const resolvedPerms = assignedRoleIds.flatMap(rid => rolePermsByRole.get(rid) ?? []).sort().join(',');
    const expectedPerms = [...original.permissions].sort().join(',');
    if (resolvedRole !== original.role || resolvedPerms !== expectedPerms) {
      console.error(`VERIFICATION FAILED for user #${original.id}: role=${resolvedRole}, perms=${resolvedPerms}`);
      ok = false;
    }
  }
  if (!ok) {
    console.error(`Restore from backup if needed: ${backupPath}`);
    process.exit(1);
  }

  console.log(`Migrated ${users.length} users, ${roles.length} roles, ${permissions.length} permissions.`);
  console.log(`user_roles rows: ${userRoles.length}, role_permissions rows: ${rolePermissions.length}. All verified.`);
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
