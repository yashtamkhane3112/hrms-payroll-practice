// CONCEPT: Admin API for Normalized RBAC
// What it does: Exposes CRUD over the five RBAC tables (roles, permissions,
// user_roles, role_permissions) so permissions can be managed at runtime.
// Why we use it: This is the payoff of normalization. Before, changing what a
// "manager" could do meant editing every manager's JSON record. Now it's one
// API call that writes one table — and because authMiddleware resolves
// permissions from tables per request, the change is live immediately.
//
// PRODUCTION NOTE: every endpoint here requires the `user:manage` permission
// (admin-only in the seed). In a real deployment you'd also write an audit log
// entry for each mutation ("who granted what to whom, when") — compliance
// requirements like SOC2 expect it. We log to console here as the mock analog.

import { Router } from 'express';
import { z } from 'zod';
import { readData, writeData, getNextId } from '../utils/dataStore.js';
import { authMiddleware } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import { validate } from '../middleware/validation.js';
import { artificialDelay, maybeChaos } from '../utils/delay.js';
import { hashPassword } from '../utils/passwords.js';

const router = Router();

router.use(authMiddleware);
router.use(async (req, res, next) => {
  await artificialDelay();
  maybeChaos();
  next();
});

// ---------------- Helpers ----------------

// CONCEPT: Envelope composition (JOIN made by hand)
// Builds the API's read models by joining tables in code. In SQL this is one
// query with JOINs; with JSON files we do filter/map per level.
async function buildRoleView() {
  const [roles, permissions, rolePermissions, userRoles] = await Promise.all([
    readData('roles'),
    readData('permissions'),
    readData('role_permissions'),
    readData('user_roles')
  ]);
  const permById = new Map(permissions.map(p => [p.id, p]));
  return roles.map(role => {
    const permIds = rolePermissions.filter(rp => rp.roleId === role.id).map(rp => rp.permissionId);
    return {
      ...role,
      permissions: permIds.map(id => permById.get(id)).filter(Boolean),
      userCount: userRoles.filter(ur => ur.roleId === role.id).length
    };
  });
}

async function buildUserView() {
  const [users, roles, userRoles] = await Promise.all([
    readData('users'),
    readData('roles'),
    readData('user_roles')
  ]);
  const roleById = new Map(roles.map(r => [r.id, r]));
  return users.map(({ password: _pw, passwordHash: _ph, ...user }) => ({
    ...user,
    roles: userRoles
      .filter(ur => ur.userId === user.id)
      .map(ur => roleById.get(ur.roleId))
      .filter(Boolean)
  }));
}

// ---------------- Roles ----------------

const roleSchema = z.object({
  name: z.string().min(2).max(50),
  description: z.string().max(200).optional().default('')
});

router.get('/roles', requirePermission('user:manage'), async (req, res) => {
  res.json({ success: true, data: await buildRoleView() });
});

router.post('/roles', validate(roleSchema), requirePermission('user:manage'), async (req, res) => {
  const roles = await readData('roles');
  const { name, description } = req.body;
  if (roles.some(r => r.name.toLowerCase() === name.toLowerCase())) {
    return res.status(409).json({
      success: false,
      error: { code: 'DUPLICATE_NAME', message: `Role "${name}" already exists` },
      statusCode: 409
    });
  }
  const role = { id: getNextId(roles), name, description };
  await writeData('roles', [...roles, role]);
  console.log(`[audit] role created: ${name} by user #${req.user.sub}`);
  res.status(201).json({ success: true, data: role });
});

router.patch('/roles/:id', validate(roleSchema.partial()), requirePermission('user:manage'), async (req, res) => {
  const roles = await readData('roles');
  const id = Number(req.params.id);
  const role = roles.find(r => r.id === id);
  if (!role) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Role ${id} not found` },
      statusCode: 404
    });
  }
  const { name, description } = req.body;
  if (name && roles.some(r => r.id !== id && r.name.toLowerCase() === name.toLowerCase())) {
    return res.status(409).json({
      success: false,
      error: { code: 'DUPLICATE_NAME', message: `Role "${name}" already exists` },
      statusCode: 409
    });
  }
  if (name) role.name = name;
  if (description !== undefined) role.description = description;
  await writeData('roles', roles);
  console.log(`[audit] role #${id} updated by user #${req.user.sub}`);
  res.json({ success: true, data: role });
});

router.delete('/roles/:id', requirePermission('user:manage'), async (req, res) => {
  const [roles, userRoles, rolePermissions] = await Promise.all([
    readData('roles'), readData('user_roles'), readData('role_permissions')
  ]);
  const id = Number(req.params.id);
  const role = roles.find(r => r.id === id);
  if (!role) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Role ${id} not found` },
      statusCode: 404
    });
  }
  // CONCEPT: Referential integrity on delete (same rule as departments)
  // A role with assigned users can't be silently deleted — that would strand
  // those users with zero roles/permissions. Return 409 and let the client decide.
  if (userRoles.some(ur => ur.roleId === id)) {
    return res.status(409).json({
      success: false,
      error: { code: 'ROLE_IN_USE', message: `Role "${role.name}" is assigned to users. Reassign them first.` },
      statusCode: 409
    });
  }
  await writeData('roles', roles.filter(r => r.id !== id));
  // Delete the role's permission grants too (cascade delete — in SQL this is
  // ON DELETE CASCADE on the role_permissions.role_id foreign key).
  await writeData('role_permissions', rolePermissions.filter(rp => rp.roleId !== id));
  console.log(`[audit] role #${id} (${role.name}) deleted by user #${req.user.sub}`);
  res.json({ success: true, data: { message: `Role "${role.name}" deleted` } });
});

// ---------------- Permissions ----------------

const permissionSchema = z.object({
  key: z.string().regex(/^[a-z]+(:[a-z*]+)+$/, 'Key must look like "resource:action" or "resource:action:scope"'),
  description: z.string().max(200).optional().default('')
});

router.get('/permissions', requirePermission('user:manage'), async (req, res) => {
  const [permissions, rolePermissions] = await Promise.all([
    readData('permissions'), readData('role_permissions')
  ]);
  // Annotate each permission with which roles currently hold it, so the admin
  // UI can render the full matrix without another request.
  res.json({
    success: true,
    data: permissions.map(p => ({
      ...p,
      roleIds: rolePermissions.filter(rp => rp.permissionId === p.id).map(rp => rp.roleId)
    }))
  });
});

router.post('/permissions', validate(permissionSchema), requirePermission('user:manage'), async (req, res) => {
  const permissions = await readData('permissions');
  const { key, description } = req.body;
  if (permissions.some(p => p.key === key)) {
    return res.status(409).json({
      success: false,
      error: { code: 'DUPLICATE_KEY', message: `Permission "${key}" already exists` },
      statusCode: 409
    });
  }
  const permission = { id: getNextId(permissions), key, description };
  await writeData('permissions', [...permissions, permission]);
  console.log(`[audit] permission created: ${key} by user #${req.user.sub}`);
  res.status(201).json({ success: true, data: permission });
});

router.delete('/permissions/:id', requirePermission('user:manage'), async (req, res) => {
  const [permissions, rolePermissions] = await Promise.all([
    readData('permissions'), readData('role_permissions')
  ]);
  const id = Number(req.params.id);
  const permission = permissions.find(p => p.id === id);
  if (!permission) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Permission ${id} not found` },
      statusCode: 404
    });
  }
  if (rolePermissions.some(rp => rp.permissionId === id)) {
    return res.status(409).json({
      success: false,
      error: { code: 'PERMISSION_IN_USE', message: `Permission "${permission.key}" is granted to roles. Revoke it first.` },
      statusCode: 409
    });
  }
  await writeData('permissions', permissions.filter(p => p.id !== id));
  console.log(`[audit] permission deleted: ${permission.key} by user #${req.user.sub}`);
  res.json({ success: true, data: { message: `Permission "${permission.key}" deleted` } });
});

// ---------------- Role <-> Permission grants ----------------

// CONCEPT: PUT as "replace set" semantics
// What it does: Accepts the complete list of permission ids a role should have,
// and makes reality match it (delete missing rows, insert new rows).
// Why we use it: The UI is a checkbox matrix. A single PUT describing the final
// state is much easier for clients than diffing add/remove calls — the server
// computes the diff. This is the standard REST pattern for set-valued relations.
const grantsSchema = z.object({
  permissionIds: z.array(z.number().int().positive())
});

router.put('/roles/:id/permissions', validate(grantsSchema), requirePermission('user:manage'), async (req, res) => {
  const [roles, permissions, rolePermissions] = await Promise.all([
    readData('roles'), readData('permissions'), readData('role_permissions')
  ]);
  const roleId = Number(req.params.id);
  if (!roles.some(r => r.id === roleId)) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Role ${roleId} not found` },
      statusCode: 404
    });
  }
  // Validate every requested permission exists (foreign-key check by hand).
  const knownIds = new Set(permissions.map(p => p.id));
  const requested = [...new Set(req.body.permissionIds)];
  const unknown = requested.filter(pid => !knownIds.has(pid));
  if (unknown.length > 0) {
    return res.status(400).json({
      success: false,
      error: { code: 'UNKNOWN_PERMISSION', message: `Unknown permission ids: ${unknown.join(', ')}` },
      statusCode: 400
    });
  }
  const kept = rolePermissions.filter(rp => rp.roleId !== roleId);
  const next = [...kept, ...requested.map(permissionId => ({ roleId, permissionId }))];
  await writeData('role_permissions', next);
  console.log(`[audit] role #${roleId} permissions replaced (${requested.length} grants) by user #${req.user.sub}`);
  res.json({ success: true, data: { roleId, permissionIds: requested } });
});

// ---------------- Users <-> Roles ----------------

const userRolesSchema = z.object({
  roleIds: z.array(z.number().int().positive())
});

router.get('/users', requirePermission('user:manage'), async (req, res) => {
  res.json({ success: true, data: await buildUserView() });
});

// Create a login account. The login email + password are what the new user
// signs in with (POST /auth/login). Passwords are stored exactly like the
// seed accounts in this mock API (plain text in users.json) and are NEVER
// returned by any endpoint here — responses use the password-free user view.
// employeeId optionally links the login to an employee record so ":own"
// permissions scope to that person; roleIds are the initial role assignment.
export const createUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6),
  employeeId: z.number().int().positive().nullable().optional(),
  roleIds: z.array(z.number().int().positive()).optional()
});

router.post('/users', validate(createUserSchema), requirePermission('user:manage'), async (req, res) => {
  const [users, roles, employees, userRoles] = await Promise.all([
    readData('users'), readData('roles'), readData('employees'), readData('user_roles')
  ]);
  const { name, email, password } = req.body;
  const employeeId = req.body.employeeId ?? null;
  const requestedRoleIds = [...new Set(req.body.roleIds ?? [])];

  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({
      success: false,
      error: { code: 'DUPLICATE_EMAIL', message: `A user with email "${email}" already exists` },
      statusCode: 409
    });
  }
  if (employeeId != null && !employees.some(e => e.id === employeeId)) {
    return res.status(400).json({
      success: false,
      error: { code: 'UNKNOWN_EMPLOYEE', message: `Employee ${employeeId} does not exist` },
      statusCode: 400
    });
  }
  const knownRoleIds = new Set(roles.map(r => r.id));
  const unknownRoleIds = requestedRoleIds.filter(rid => !knownRoleIds.has(rid));
  if (unknownRoleIds.length > 0) {
    return res.status(400).json({
      success: false,
      error: { code: 'UNKNOWN_ROLE', message: `Unknown role ids: ${unknownRoleIds.join(', ')}` },
      statusCode: 400
    });
  }

  const user = { id: getNextId(users), email, passwordHash: hashPassword(password), name, employeeId };
  await writeData('users', [...users, user]);
  if (requestedRoleIds.length > 0) {
    await writeData('user_roles', [
      ...userRoles,
      ...requestedRoleIds.map(roleId => ({ userId: user.id, roleId }))
    ]);
  }
  console.log(`[audit] user created: ${email} (user #${user.id}) with ${requestedRoleIds.length} role(s) by user #${req.user.sub}`);

  const roleById = new Map(roles.map(r => [r.id, r]));
  res.status(201).json({
    success: true,
    data: {
      id: user.id,
      email: user.email,
      name: user.name,
      employeeId: user.employeeId,
      roles: requestedRoleIds.map(rid => roleById.get(rid)).filter(Boolean)
    }
  });
});

router.put('/users/:id/roles', validate(userRolesSchema), requirePermission('user:manage'), async (req, res) => {
  const [users, roles, userRoles] = await Promise.all([
    readData('users'), readData('roles'), readData('user_roles')
  ]);
  const userId = Number(req.params.id);
  if (!users.some(u => u.id === userId)) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `User ${userId} not found` },
      statusCode: 404
    });
  }
  const knownIds = new Set(roles.map(r => r.id));
  const requested = [...new Set(req.body.roleIds)];
  const unknown = requested.filter(rid => !knownIds.has(rid));
  if (unknown.length > 0) {
    return res.status(400).json({
      success: false,
      error: { code: 'UNKNOWN_ROLE', message: `Unknown role ids: ${unknown.join(', ')}` },
      statusCode: 400
    });
  }
  // Guardrail: don't let the admin strip their own last admin role and lock
  // everyone (including themselves) out of user management. Cheap to check,
  // prevents the classic "accidentally demoted myself" support ticket.
  const isSelf = req.user.sub === userId;
  const adminRoleId = roles.find(r => r.name === 'admin')?.id;
  if (isSelf && adminRoleId && !requested.includes(adminRoleId)) {
    return res.status(409).json({
      success: false,
      error: { code: 'SELF_DEMOTE_BLOCKED', message: 'You cannot remove your own admin role.' },
      statusCode: 409
    });
  }
  const kept = userRoles.filter(ur => ur.userId !== userId);
  await writeData('user_roles', [...kept, ...requested.map(roleId => ({ userId, roleId }))]);
  console.log(`[audit] user #${userId} roles replaced (${requested.length}) by user #${req.user.sub}`);
  res.json({ success: true, data: { userId, roleIds: requested } });
});

export default router;
