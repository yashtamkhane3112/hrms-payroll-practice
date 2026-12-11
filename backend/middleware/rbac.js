import { readData } from '../utils/dataStore.js';

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
        statusCode: 401
      });
    }

    const userPermissions = req.user.permissions || [];
    const hasPermission = userPermissions.includes(permission) ||
      userPermissions.includes('*') ||
      (permission.includes(':') && userPermissions.includes(permission.split(':')[0] + ':*'));

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: `Permission required: ${permission}` },
        statusCode: 403
      });
    }

    next();
  };
}

// CONCEPT: Scoped Permissions ("view:own" vs "view")
// What it does: Like requirePermission, but when the user only holds the
// ":own" variant of the permission, it (a) still allows the request and
// (b) attaches `req.ownScope = employeeId` so the handler filters data down
// to the user's own records.
// Why we use it: Employees should see THEIR attendance/leave, not the whole
// company's. A boolean check can't express "you may read, but only your rows".
// The middleware computes the scope once, and handlers just apply
// `req.ownScope` when present — no per-route permission math.
//
// Resolution rules:
//   has "attendance:view"          -> full access, no scope
//   has only "attendance:view:own" -> scoped access (requires user.employeeId)
//   has neither                    -> 403
export function requireScopedPermission(permission) {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
        statusCode: 401
      });
    }

    const perms = req.user.permissions || [];
    const hasFull = perms.includes(permission) || perms.includes('*') ||
      (permission.includes(':') && perms.includes(permission.split(':')[0] + ':*'));
    if (hasFull) {
      return next();
    }

    const ownVariant = `${permission}:own`;
    if (!perms.includes(ownVariant)) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: `Permission required: ${permission}` },
        statusCode: 403
      });
    }

    // The ":own" grant needs to know WHICH records are "own". That comes from
    // users.employeeId — the login account's link to its employee record.
    // A user with :own permission but no employee link is a data integrity
    // problem; fail closed rather than leaking all rows.
    const users = await readData('users');
    const user = users.find(u => u.id === req.user.sub);
    if (!user || user.employeeId == null) {
      return res.status(403).json({
        success: false,
        error: { code: 'NO_OWNED_RECORD', message: 'Account is not linked to an employee record' },
        statusCode: 403
      });
    }

    req.ownScope = { employeeId: user.employeeId };
    next();
  };
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
        statusCode: 401
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: `Role required: ${roles.join(' or ')}` },
        statusCode: 403
      });
    }

    next();
  };
}