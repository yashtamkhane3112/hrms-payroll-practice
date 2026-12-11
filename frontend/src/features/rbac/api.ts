import { api } from '@services/api';
import type {
  RbacRole,
  RbacPermission,
  RbacUser,
  RbacListResponse,
  RbacItemResponse,
  RbacMessageResponse,
  SetRolePermissionsPayload,
  SetUserRolesPayload,
  CreateRbacUserPayload
} from './types';

// CONCEPT: Query Keys Factory (rbac)
// What it does: Same pattern as departmentKeys — one object generating every
// key this feature uses. 'roles-list' and 'permissions-list' are separate
// subtrees so a role rename doesn't refetch the permission matrix.
// Why invalidating ALL of rbac matters for one specific case: when a role's
// permission grants change, the LOGGED-IN user's own permissions may have
// changed too (the backend resolves them per request). The auth store holds a
// snapshot from login time, so after any grant mutation we also invalidate
// ['auth'] to trigger /auth/me refetch — see useRbacMutations.
export const rbacKeys = {
  all: ['rbac'] as const,
  roles: () => [...rbacKeys.all, 'roles'] as const,
  permissions: () => [...rbacKeys.all, 'permissions'] as const,
  users: () => [...rbacKeys.all, 'users'] as const,
};

// Query functions — pure API calls. Note the URLs include the /rbac prefix;
// the api client's baseURL is /api, so '/rbac/roles' hits /api/rbac/roles.

export async function fetchRbacRoles(): Promise<RbacListResponse<RbacRole>> {
  const response = await api.get<RbacListResponse<RbacRole>>('/rbac/roles');
  return response.data;
}

export async function fetchRbacPermissions(): Promise<RbacListResponse<RbacPermission>> {
  const response = await api.get<RbacListResponse<RbacPermission>>('/rbac/permissions');
  return response.data;
}

export async function fetchRbacUsers(): Promise<RbacListResponse<RbacUser>> {
  const response = await api.get<RbacListResponse<RbacUser>>('/rbac/users');
  return response.data;
}

export async function createRbacRole(
  data: { name: string; description?: string }
): Promise<RbacItemResponse<RbacRole>> {
  const response = await api.post<RbacItemResponse<RbacRole>>('/rbac/roles', data);
  return response.data;
}

export async function deleteRbacRole(id: number): Promise<RbacMessageResponse> {
  const response = await api.delete<RbacMessageResponse>(`/rbac/roles/${id}`);
  return response.data;
}

export async function createRbacPermission(
  data: { key: string; description?: string }
): Promise<RbacItemResponse<RbacPermission>> {
  const response = await api.post<RbacItemResponse<RbacPermission>>('/rbac/permissions', data);
  return response.data;
}

export async function deleteRbacPermission(id: number): Promise<RbacMessageResponse> {
  const response = await api.delete<RbacMessageResponse>(`/rbac/permissions/${id}`);
  return response.data;
}

// CONCEPT: Replace-set semantics on the client
// The UI sends the COMPLETE desired permission/role id list; the server diffs
// it against current rows (delete missing, keep existing, insert new). One
// request per matrix save — far simpler than tracking adds and removes
// separately and replaying them as individual calls.
export async function setRolePermissions(
  roleId: number,
  payload: SetRolePermissionsPayload
): Promise<RbacItemResponse<{ roleId: number; permissionIds: number[] }>> {
  const response = await api.put<RbacItemResponse<{ roleId: number; permissionIds: number[] }>>(
    `/rbac/roles/${roleId}/permissions`,
    payload
  );
  return response.data;
}

export async function createRbacUser(
  data: CreateRbacUserPayload
): Promise<RbacItemResponse<RbacUser>> {
  const response = await api.post<RbacItemResponse<RbacUser>>('/rbac/users', data);
  return response.data;
}

export async function setUserRoles(
  userId: number,
  payload: SetUserRolesPayload
): Promise<RbacItemResponse<{ userId: number; roleIds: number[] }>> {
  const response = await api.put<RbacItemResponse<{ userId: number; roleIds: number[] }>>(
    `/rbac/users/${userId}/roles`,
    payload
  );
  return response.data;
}
