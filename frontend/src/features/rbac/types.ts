// CONCEPT: RBAC Feature Types
// What it does: Describes the shapes returned by the /api/rbac endpoints.
// Why we hand-write interfaces here (not Zod-inferred): unlike departments,
// this feature has NO form for the core data — the matrix is checkboxes, not
// text inputs — so there's no zodResolver to feed. Types document the wire
// format; the Zod schemas live on the BACKEND (the API validates its own
// writes). Client-side forms only need schemas for the two small create
// dialogs (role name, permission key), which live in schemas.ts.

// A permission row, as the roles endpoint embeds it
export interface PermissionRef {
  id: number;
  key: string;
  description: string;
}

// A role with its full permission list + user count (the "role view")
export interface RbacRole {
  id: number;
  name: string;
  description?: string;
  permissions: PermissionRef[];
  userCount: number;
}

// A permission annotated with which roles currently hold it (the "permission
// view") — roleIds drives the checkbox matrix's initial state.
export interface RbacPermission extends PermissionRef {
  roleIds: number[];
}

// A user account with its assigned roles (passwords never leave the server)
export interface RbacUser {
  id: number;
  email: string;
  name: string;
  employeeId: number | null;
  roles: { id: number; name: string }[];
}

// API response envelopes (same envelope as every other feature)
export interface RbacListResponse<T> {
  success: true;
  data: T[];
}

export interface RbacItemResponse<T> {
  success: true;
  data: T;
}

export interface RbacMessageResponse {
  success: true;
  data: { message: string };
}

// Replace-set PUT payloads — the FULL desired list, not a diff.
export interface SetRolePermissionsPayload {
  permissionIds: number[];
}

export interface SetUserRolesPayload {
  roleIds: number[];
}

// Create-user payload: login email + password are what the new user signs in
// with; employeeId optionally links the login to an employee record.
export interface CreateRbacUserPayload {
  name: string;
  email: string;
  password: string;
  employeeId: number | null;
  roleIds: number[];
}

// A single saved permission change, recorded locally (localStorage) by the
// Permission Matrix when a role's grants are saved. `previousValue`/`newValue`
// are the grant states immediately before/after that save.
export interface PermissionAuditEntry {
  id: string;
  roleId: number;
  role: string;
  permissionId: number;
  permissionKey: string;
  previousValue: boolean;
  newValue: boolean;
  timestamp: string;
}
