import { useState } from 'react';
import { useRbacRoles, useRbacPermissions, useRbacUsers, useRbacMutations } from '../hooks/useRbac';
import { RolesPanel } from '../components/RolesPanel';
import { PermissionMatrix } from '../components/PermissionMatrix';
import { UsersPanel } from '../components/UsersPanel';
import { useEmployees } from '@features/employees/hooks/useEmployees';
import { Button } from '@shared/components/Button';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import { getApiErrorMessage } from '@shared/utils/apiError';

// CONCEPT: RBAC Page
// What it does: Single admin screen managing the entire roles<->permissions<->users
// relation system. The three panels are shown one at a time behind tab
// buttons on the SAME page (no separate routes), so each section — Roles,
// Permission Matrix, Users & Roles — gets a full-width view:
//   - RolesPanel: create/delete roles, see each role's grants + user count
//   - PermissionMatrix: checkbox grid granting/revoking permissions per role
//     (with the Audit Logs section below it, from the matrix component)
//   - UsersPanel: assign/revoke roles per user
//
// All three read from TanStack Query (shared cache) and write through
// useRbacMutations, which invalidates queries + refreshes /auth/me after any
// grant change (so the admin's own permission snapshot stays in sync).
//
// Authorization: /api/rbac endpoints are all gated on `user:manage` (admin
// only). The Can component hides the nav item + page content for non-admins,
// but the BACKEND enforces this on every request — UI hiding is UX, not security.

type RbacTab = 'roles' | 'matrix' | 'users';

const RBAC_TABS: { key: RbacTab; label: string }[] = [
  { key: 'roles', label: 'Roles' },
  { key: 'matrix', label: 'Permission Matrix' },
  { key: 'users', label: 'Users' },
];

export function RbacPage() {
  const [activeTab, setActiveTab] = useState<RbacTab>('roles');
  const rolesQuery = useRbacRoles();
  const permissionsQuery = useRbacPermissions();
  const usersQuery = useRbacUsers();
  // Only feeds the Add User "linked employee" dropdown — deliberately not
  // part of isLoading/firstError above, so an employees failure never blocks
  // the RBAC screen (the dropdown just stays empty).
  const employeesQuery = useEmployees({ limit: 100 });

  const { setPermissions, setUserRoles, createUser, createRole, deleteRole, createPermission } =
    useRbacMutations();

  const isLoading = rolesQuery.isLoading || permissionsQuery.isLoading || usersQuery.isLoading;
  const isFetching = rolesQuery.isFetching || permissionsQuery.isFetching || usersQuery.isFetching;
  const firstError = rolesQuery.error ?? permissionsQuery.error ?? usersQuery.error;

  // Handlers wired to mutations with toast-based feedback (toast shown in
  // useRbacMutations onSuccess/onError; here we just trigger).
  const handleSetPermissions = async (roleId: number, permissionIds: number[]) => {
    await setPermissions.mutateAsync({ roleId, permissionIds });
  };

  const handleSetUserRoles = async (userId: number, roleIds: number[]) => {
    await setUserRoles.mutateAsync({ userId, roleIds });
  };

  const handleCreateUser = async (data: Parameters<typeof createUser.mutateAsync>[0]) => {
    await createUser.mutateAsync(data);
  };

  const handleCreateRole = async (data: { name: string; description?: string }) => {
    await createRole.mutateAsync(data);
  };

  const handleDeleteRole = async (id: number) => {
    await deleteRole.mutateAsync(id);
  };

  const handleCreatePermission = async (data: { key: string; description?: string }) => {
    await createPermission.mutateAsync(data);
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <LoadingSpinner size="lg" />
        <p>Loading RBAC data...</p>
      </div>
    );
  }

  if (firstError) {
    return (
      <div className="rbac-page">
        <header className="rbac-page-header">
          <h1>Access Control</h1>
          <p className="rbac-page-subtitle">Manage roles, permissions, and user assignments.</p>
        </header>
        <div className="error-state" role="alert">
          <h2>Failed to load RBAC data</h2>
          <p>{getApiErrorMessage(firstError, 'Unknown error')}</p>
          <Button
            onClick={() => {
              void Promise.all([
                rolesQuery.refetch(),
                permissionsQuery.refetch(),
                usersQuery.refetch()
              ]);
            }}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rbac-page" aria-label="Role-Based Access Control management">
      <header className="rbac-page-header">
        <h1>Access Control</h1>
        <p className="rbac-page-subtitle">
          Manage roles, permissions, and which roles each user holds. Grants
          take effect immediately on the next API request.
        </p>
      </header>

      {/* Section buttons: switch views on this same page (no routing). Only
          the active panel is mounted, so each table gets the full width. */}
      <div className="rbac-tabs" role="tablist" aria-label="Access control sections">
        {RBAC_TABS.map(tab => (
          <Button
            key={tab.key}
            role="tab"
            aria-selected={activeTab === tab.key}
            variant={activeTab === tab.key ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {activeTab === 'roles' && (
        <div role="tabpanel">
          <RolesPanel
            roles={rolesQuery.data?.data ?? []}
            isLoading={isLoading}
            isFetching={isFetching}
            onCreate={handleCreateRole}
            onDelete={handleDeleteRole}
          />
        </div>
      )}

      {activeTab === 'matrix' && (
        <div role="tabpanel">
          <PermissionMatrix
            roles={rolesQuery.data?.data ?? []}
            permissions={permissionsQuery.data?.data ?? []}
            isLoading={isLoading}
            isFetching={isFetching}
            onSave={handleSetPermissions}
          />
        </div>
      )}

      {activeTab === 'users' && (
        <div role="tabpanel">
          <UsersPanel
            users={usersQuery.data?.data ?? []}
            roles={rolesQuery.data?.data?.map(r => ({ id: r.id, name: r.name })) ?? []}
            employees={(employeesQuery.data?.data ?? []).flatMap(e =>
              e.id != null ? [{ id: e.id, name: e.name, email: e.email }] : []
            )}
            isLoading={isLoading}
            isFetching={isFetching}
            onSetRoles={handleSetUserRoles}
            onCreateUser={handleCreateUser}
          />
        </div>
      )}

      {activeTab === 'matrix' && (
      <div className="rbac-create-permission">
        {/* Inline create permission (small form, no modal to keep it simple) */}
        <form
          noValidate
          className="rbac-create-permission-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const keyInput = form.elements.namedItem('key') as HTMLInputElement | null;
            const descInput = form.elements.namedItem('description') as HTMLInputElement | null;
            if (!keyInput?.value.trim()) return;
            try {
              await handleCreatePermission({
                key: keyInput.value.trim(),
                description: descInput?.value.trim() || undefined,
              });
              keyInput.value = '';
              if (descInput) descInput.value = '';
            } catch {
              // Mutation onError already showed the API message.
            }
          }}
        >
          <label htmlFor="new-perm-key">New permission key</label>
          <input
            id="new-perm-key"
            name="key"
            type="text"
            placeholder="e.g. report:export"
            className="form-input"
          />
          <input
            id="new-perm-description"
            name="description"
            type="text"
            aria-label="Permission description (optional)"
            placeholder="Description (optional)"
            className="form-input"
          />
          <Button type="submit" size="sm">Add Permission</Button>
        </form>
      </div>
      )}

      {activeTab === 'roles' && (
      <div className="rbac-create-role">
        <form
          noValidate
          className="rbac-create-role-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const nameInput = form.elements.namedItem('name') as HTMLInputElement | null;
            const descInput = form.elements.namedItem('description') as HTMLInputElement | null;
            if (!nameInput?.value.trim()) return;
            try {
              await handleCreateRole({
                name: nameInput.value.trim(),
                description: descInput?.value.trim() || undefined,
              });
              nameInput.value = '';
              if (descInput) descInput.value = '';
            } catch {
              // Mutation onError already showed the API message.
            }
          }}
        >
          <label htmlFor="new-role-name">New role</label>
          <input
            id="new-role-name"
            name="name"
            type="text"
            placeholder="e.g. auditor"
            className="form-input"
          />
          <input
            id="new-role-description"
            name="description"
            type="text"
            aria-label="Role description (optional)"
            placeholder="Description (optional)"
            className="form-input"
          />
          <Button type="submit" size="sm">Add Role</Button>
        </form>
      </div>
      )}
    </div>
  );
}
