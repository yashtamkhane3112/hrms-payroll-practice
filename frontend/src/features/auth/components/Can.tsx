import { useContext } from 'react';
import { AuthContext } from '@features/auth/hooks/useAuth';

interface CanProps {
  permission: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

// CONCEPT: Permission-Based Rendering (RBAC UI)
// What it does: Conditionally renders children only if user has required permission.
// Why we use it: Declarative way to hide/show UI based on permissions.
// Important: This is UI-only! Backend must enforce permissions on every API call.
export function Can({ permission, children, fallback = null }: CanProps) {
  const context = useContext(AuthContext);
  if (!context) return <>{fallback}</>;
  const { user } = context;

  if (!user) return <>{fallback}</>;

  const userPermissions = user.permissions ?? [];
  
  // CONCEPT: Permission matching logic
  // What it does: Checks if user has exact permission OR wildcard OR parent permission.
  // Example: 'employee:view' matches 'employee:*' (parent) or '*' (super admin).
  // Scoped-grant case: holding 'leave:view:own' also satisfies a 'leave:view'
  // UI gate — the user may open the page/nav, and the API scopes the rows to
  // their own records (requireScopedPermission server-side). Without this,
  // employee-role users (who only hold :own variants) would see no Leaves /
  // Attendance / Employees navigation at all and could never apply for leave.
  // This only widens VIEW-type gates in the UI; create/edit/delete/approve
  // gates never have :own variants held, and the API remains the boundary.
  const hasPermission = userPermissions.includes(permission) ||
    userPermissions.includes(`${permission}:own`) ||
    userPermissions.includes('*') ||
    (permission.includes(':') && userPermissions.includes(permission.split(':')[0] + ':*'));

  return hasPermission ? <>{children}</> : <>{fallback}</>;
}