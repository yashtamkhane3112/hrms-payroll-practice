import { useState, useCallback, useId } from 'react';
import { Button } from '@shared/components/Button';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import { Modal } from '@shared/components/Modal';
import { Can } from '@features/auth/components/Can';
import type { RbacUser, CreateRbacUserPayload } from '../types';

// CONCEPT: UsersPanel
// What it does: Lists users with their assigned roles, plus an "Assign Roles"
// modal that opens a checkbox grid of all available roles for a selected user.
// Why checkboxes instead of a select: role assignment is a many-to-many join,
// so a checkbox grid matches the permission matrix pattern and makes it
// impossible to accidentally pick an invalid role id.
//
// NOTE: roles list comes from the page (useRbacRoles) — passed as a prop —
// so the assign modal and the role list share one cache entry.

interface UsersPanelProps {
  users: RbacUser[];
  roles: { id: number; name: string }[];
  employees: { id: number; name: string; email: string }[];
  isLoading: boolean;
  isFetching: boolean;
  onSetRoles: (userId: number, roleIds: number[]) => Promise<void>;
  onCreateUser: (data: CreateRbacUserPayload) => Promise<void>;
}

export function UsersPanel({ users, roles, employees, isLoading, isFetching, onSetRoles, onCreateUser }: UsersPanelProps) {
  const formId = useId();
  const [assignOpen, setAssignOpen] = useState(false);
  const [assigningUserId, setAssigningUserId] = useState<number | null>(null);
  const [assignedRoleIds, setAssignedRoleIds] = useState<number[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Add User form state (login account creation). The password lives only in
  // this local state until submit — it is never rendered back into the table.
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newEmployeeId, setNewEmployeeId] = useState('');
  const [newRoleIds, setNewRoleIds] = useState<number[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  // Local checkbox state — an id array that maps 1:1 to the PUT body
  // ({ roleIds: number[] }). No RHF needed: each checkbox is a boolean
  // derived from membership in this array.
  const toggleRole = useCallback((roleId: number) => {
    setAssignedRoleIds(prev =>
      prev.includes(roleId) ? prev.filter(id => id !== roleId) : [...prev, roleId]
    );
  }, []);

  const openAssign = useCallback((user: RbacUser) => {
    setAssigningUserId(user.id);
    setAssignedRoleIds(user.roles.map(r => r.id));
    setAssignOpen(true);
  }, []);

  const closeAssign = useCallback(() => {
    setAssignOpen(false);
    setAssigningUserId(null);
  }, []);

  const handleAssign = async () => {
    if (!assigningUserId) return;
    setIsSaving(true);
    try {
      await onSetRoles(assigningUserId, assignedRoleIds);
      closeAssign();
    } catch {
      // Mutation onError already showed the API message; keep the modal open.
    } finally {
      setIsSaving(false);
    }
  };

  const toggleCreateRole = useCallback((roleId: number) => {
    setNewRoleIds(prev =>
      prev.includes(roleId) ? prev.filter(id => id !== roleId) : [...prev, roleId]
    );
  }, []);

  const openCreate = useCallback(() => {
    setNewName('');
    setNewEmail('');
    setNewPassword('');
    setNewEmployeeId('');
    setNewRoleIds([]);
    setCreateOpen(true);
  }, []);

  const closeCreate = useCallback(() => {
    if (isCreating) return;
    setCreateOpen(false);
  }, [isCreating]);

  const canSubmitCreate =
    newName.trim().length >= 2 &&
    newEmail.trim().includes('@') &&
    newPassword.length >= 6 &&
    !isCreating;

  const handleCreateUser = async () => {
    if (!canSubmitCreate) return;
    setIsCreating(true);
    try {
      await onCreateUser({
        name: newName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        employeeId: newEmployeeId === '' ? null : Number(newEmployeeId),
        roleIds: newRoleIds,
      });
      setCreateOpen(false);
    } catch {
      // Mutation onError already showed the API message; keep the form open.
    } finally {
      setIsCreating(false);
    }
  };

  const displayRoles = (user: RbacUser) => {
    if (user.roles.length === 0) return <span className="rbac-perm-desc">none</span>;
    return (
      <div className="rbac-chips">
        {user.roles.map(r => (
          <span key={r.id} className="badge badge-secondary">{r.name}</span>
        ))}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="table-loading">
        <LoadingSpinner size="lg" />
        <p>Loading users...</p>
      </div>
    );
  }

  return (
    <section className="rbac-panel" aria-labelledby="users-heading">
      <div className="rbac-panel-header">
        <h2 id="users-heading">Users</h2>
        <Can permission="user:manage" fallback={<button disabled className="btn-disabled">Add User</button>}>
          <Button size="sm" onClick={openCreate}>+ Add User</Button>
        </Can>
      </div>

      {users.length === 0 ? (
        <div className="table-empty"><p>No users found.</p></div>
      ) : (
        <div className="table-container">
          <table className="employee-table" role="grid">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Linked Employee</th>
                <th scope="col">Current Roles</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td><strong>{user.name}</strong></td>
                  <td>{user.email}</td>
                  <td>
                    {user.employeeId ? `#${user.employeeId}` : <span className="rbac-perm-desc">(system)</span>}
                  </td>
                  <td>{displayRoles(user)}</td>
                  <td>
                    <Can permission="user:manage" fallback={<button disabled className="btn-disabled">Assign</button>}>
                      <Button size="sm" onClick={() => openAssign(user)}>Assign Roles</Button>
                    </Can>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {isFetching && !isLoading && (
            <div className="background-fetch-indicator" aria-live="polite">
              <LoadingSpinner size="sm" />
              <span>Updating...</span>
            </div>
          )}
        </div>
      )}

      {/* Assign roles modal */}
      <Modal
        open={assignOpen && assigningUserId !== null}
        title={`Assign Roles to User #${assigningUserId ?? ''}`}
        onClose={closeAssign}
        size="sm"
      >
        <p className="rbac-hint">Check every role this user should hold. Unchecking removes it.</p>
        <div className="rbac-role-grid">
          {roles.map(role => (
            <label key={role.id} className="rbac-role-checkbox">
              <input
                type="checkbox"
                checked={assignedRoleIds.includes(role.id)}
                onChange={() => toggleRole(role.id)}
                disabled={isSaving}
              />
              {role.name}
            </label>
          ))}
        </div>
        <div className="form-actions">
          <Button type="button" variant="ghost" onClick={closeAssign} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="button" onClick={handleAssign} disabled={isSaving}>
            {isSaving ? <LoadingSpinner size="sm" /> : 'Save Roles'}
          </Button>
        </div>
      </Modal>

      {/* Add user modal: creates a login account (email + password) and
          optionally links it to an employee record / assigns initial roles. */}
      <Modal open={createOpen} title="Add User" onClose={closeCreate} size="md">
        <form
          noValidate
          className="employee-form"
          onSubmit={(e) => {
            e.preventDefault();
            void handleCreateUser();
          }}
        >
          <div className="form-group">
            <label htmlFor={`${formId}-name`}>Full name *</label>
            <input
              id={`${formId}-name`}
              type="text"
              className="form-input"
              placeholder="e.g., Yash"
              autoComplete="name"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              disabled={isCreating}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor={`${formId}-email`}>Login email *</label>
            <input
              id={`${formId}-email`}
              type="email"
              className="form-input"
              placeholder="yash@gmail.com"
              autoComplete="email"
              value={newEmail}
              onChange={e => setNewEmail(e.target.value)}
              disabled={isCreating}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor={`${formId}-password`}>Password *</label>
            <input
              id={`${formId}-password`}
              type="password"
              className="form-input"
              placeholder="At least 6 characters"
              autoComplete="new-password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              disabled={isCreating}
              required
            />
            <p className="rbac-hint">
              This is the password the new user signs in with. It is never shown in the table.
            </p>
          </div>

          <div className="form-group">
            <label htmlFor={`${formId}-employee`}>Linked employee</label>
            <select
              id={`${formId}-employee`}
              className="form-select"
              value={newEmployeeId}
              onChange={e => setNewEmployeeId(e.target.value)}
              disabled={isCreating}
            >
              <option value="">No linked employee (system account)</option>
              {employees.map(employee => (
                <option key={employee.id} value={employee.id}>
                  #{employee.id} {employee.name} ({employee.email})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <span className="form-label" id={`${formId}-roles-label`}>Initial roles</span>
            <div className="rbac-role-grid" role="group" aria-labelledby={`${formId}-roles-label`}>
              {roles.map(role => (
                <label key={role.id} className="rbac-role-checkbox">
                  <input
                    type="checkbox"
                    checked={newRoleIds.includes(role.id)}
                    onChange={() => toggleCreateRole(role.id)}
                    disabled={isCreating}
                  />
                  {role.name}
                </label>
              ))}
            </div>
          </div>

          <div className="form-actions">
            <Button type="button" variant="ghost" onClick={closeCreate} disabled={isCreating}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmitCreate}>
              {isCreating ? <LoadingSpinner size="sm" /> : 'Create User'}
            </Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
