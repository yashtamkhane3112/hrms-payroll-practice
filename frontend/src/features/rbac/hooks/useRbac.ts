import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  rbacKeys,
  fetchRbacRoles,
  fetchRbacPermissions,
  fetchRbacUsers,
  createRbacRole,
  deleteRbacRole,
  createRbacPermission,
  deleteRbacPermission,
  createRbacUser,
  setRolePermissions,
  setUserRoles
} from '../api';
import { useAuth } from '@features/auth/hooks/useAuth';
import { getApiErrorMessage } from '@shared/utils/apiError';
import toast from 'react-hot-toast';
import type { RbacRole, RbacPermission, RbacUser, CreateRbacUserPayload } from '../types';

// CONCEPT: RBAC Query Hooks
// What it does: Read hooks for the three RBAC tables (roles, permissions,
// users-with-roles). All are admin-only endpoints, so these hooks are only
// ever mounted from the RBAC page (which itself is permission-gated).
// Why staleTime 0 default is fine here: the RBAC screen WANTS fresh data —
// an admin granting permissions expects the matrix to reflect reality now,
// unlike departments where a 10-minute-old list is harmless.

export function useRbacRoles() {
  return useQuery({
    queryKey: rbacKeys.roles(),
    queryFn: fetchRbacRoles,
  });
}

export function useRbacPermissions() {
  return useQuery({
    queryKey: rbacKeys.permissions(),
    queryFn: fetchRbacPermissions,
  });
}

export function useRbacUsers() {
  return useQuery({
    queryKey: rbacKeys.users(),
    queryFn: fetchRbacUsers,
  });
}

// CONCEPT: The "Own Permissions Changed" Problem
// What it does: When an admin edits grants, THEY might be editing their own
// role's permissions. The backend takes effect immediately (per-request
// resolution), but the frontend's `user.permissions` is a snapshot from login.
// Why we re-sync: after ANY grant/role mutation we call refreshUser() (from
// the auth context) to refetch /auth/me and update the snapshot. Without this,
// the admin could lock themselves out of the RBAC page UI-wise: the sidebar
// `Can permission="user:manage"` would hide the nav item while the API would
// still happily accept the call. UI and server must agree.
// PRODUCTION NOTE: this is the mirror of a real concern — production apps use
// short-lived JWTs + a permissions claim refreshed via /me, or push the
// updated claims through a WebSocket. Same problem, fancier transport.

export function useRbacMutations() {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();

  // Re-sync the logged-in user's permission snapshot, then refetch all three
  // RBAC reads (grants affect all of their views).
  async function syncAfterGrantChange() {
    await Promise.all([
      refreshUser(),
      queryClient.invalidateQueries({ queryKey: rbacKeys.all }),
    ]);
  }

  // --- Set a role's permissions (checkbox matrix save) ---
  const setPermissions = useMutation({
    mutationFn: ({ roleId, permissionIds }: { roleId: number; permissionIds: number[] }) =>
      setRolePermissions(roleId, { permissionIds }),
    onSuccess: async (_data, variables) => {
      await syncAfterGrantChange();
      toast.success(`Permissions updated for role #${variables.roleId}`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to update permissions'));
    },
  });

  // --- Set a user's roles ---
  const setUserRolesMutation = useMutation({
    mutationFn: ({ userId, roleIds }: { userId: number; roleIds: number[] }) =>
      setUserRoles(userId, { roleIds }),
    onSuccess: async (_data, variables) => {
      await syncAfterGrantChange();
      toast.success(`Roles updated for user #${variables.userId}`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to update roles'));
    },
  });

  // --- Create user (login account with email + password) ---
  // The password is only ever sent to the API; it is never stored in the
  // query cache or shown in the UI. Invalidating all rbac queries refreshes
  // the users list and each role's userCount.
  const createUser = useMutation({
    mutationFn: (data: CreateRbacUserPayload) => createRbacUser(data),
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: rbacKeys.all });
      toast.success(`User "${data.data.name}" created`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to create user'));
    },
  });

  // --- Create role ---
  const createRole = useMutation({
    mutationFn: createRbacRole,
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: rbacKeys.roles() });
      toast.success(`Role "${data.data.name}" created`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to create role'));
    },
  });

  // --- Delete role (server 409s with ROLE_IN_USE if assigned) ---
  const deleteRole = useMutation({
    mutationFn: (id: number) => deleteRbacRole(id),
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: rbacKeys.roles() });
      toast.success(data.data.message);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to delete role'));
    },
  });

  // --- Create permission ---
  const createPermission = useMutation({
    mutationFn: createRbacPermission,
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: rbacKeys.permissions() });
      toast.success(`Permission "${data.data.key}" created`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to create permission'));
    },
  });

  // --- Delete permission (server 409s with PERMISSION_IN_USE if granted) ---
  const deletePermission = useMutation({
    mutationFn: (id: number) => deleteRbacPermission(id),
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: rbacKeys.permissions() });
      toast.success(data.data.message);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to delete permission'));
    },
  });

  return {
    setPermissions,
    setUserRoles: setUserRolesMutation,
    createUser,
    createRole,
    deleteRole,
    createPermission,
    deletePermission,
  };
}

// Convenience type re-exports for components
export type { RbacRole, RbacPermission, RbacUser };
