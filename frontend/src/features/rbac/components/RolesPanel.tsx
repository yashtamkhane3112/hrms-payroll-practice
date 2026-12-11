import { useState, useCallback, useId } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@shared/components/Button';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import { Modal } from '@shared/components/Modal';
import { ConfirmationDialog } from '@shared/components/ConfirmationDialog';
import { Can } from '@features/auth/components/Can';
import { rbacRoleFormSchema, type RbacRoleFormData } from '../schemas';
import type { RbacRole } from '../types';

// CONCEPT: RolesPanel
// What it does: Lists roles with their granted permission keys and user count,
// plus create (modal form) and delete (confirm dialog, server-enforced 409 if
// the role still has users).
// Why a "panel" not a page: the RBAC screen shows three related tables in one
// view — roles, the permission matrix, and users — because they model ONE
// relation system. Splitting them into routes would hide the connections.

interface RolesPanelProps {
  roles: RbacRole[];
  isLoading: boolean;
  isFetching: boolean;
  onCreate: (data: RbacRoleFormData) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export function RolesPanel({ roles, isLoading, isFetching, onCreate, onDelete }: RolesPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<RbacRole | null>(null);
  const formId = useId();

  // CONCEPT: Same RHF wiring as DepartmentForm
  // Small form (name + description), zodResolver, onBlur validation — the
  // pattern from departments reused verbatim, which is the point of templates.
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<RbacRoleFormData>({
    resolver: zodResolver(rbacRoleFormSchema),
    defaultValues: { name: '', description: '' },
    mode: 'onBlur'
  });

  const handleCreate = handleSubmit(async (data) => {
    try {
      await onCreate(data);
      reset();
      setFormOpen(false);
    } catch {
      // Mutation onError already showed the API message; keep the form open.
    }
  });

  const handleDelete = useCallback(async () => {
    if (!deleting) return;
    try {
      await onDelete(deleting.id);
      setDeleting(null);
    } catch {
      // Mutation onError already showed the API message.
    }
  }, [deleting, onDelete]);

  if (isLoading) {
    return (
      <div className="table-loading">
        <LoadingSpinner size="lg" />
        <p>Loading roles...</p>
      </div>
    );
  }

  return (
    <section className="rbac-panel" aria-labelledby="roles-heading">
      <div className="rbac-panel-header">
        <h2 id="roles-heading">Roles</h2>
        <Can permission="user:manage">
          <Button size="sm" onClick={() => setFormOpen(true)}>+ Add Role</Button>
        </Can>
      </div>

      {roles.length === 0 ? (
        <div className="table-empty"><p>No roles defined.</p></div>
      ) : (
        <div className="table-container">
          <table className="employee-table" role="grid">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Role</th>
                <th scope="col">Permissions</th>
                <th scope="col">Users</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {roles.map(role => (
                <tr key={role.id}>
                  <td>{role.id}</td>
                  <td>
                    <strong>{role.name}</strong>
                    {role.description && <div className="rbac-perm-desc">{role.description}</div>}
                  </td>
                  <td>
                    <div className="rbac-chips">
                      {role.permissions.map(p => (
                        <span key={p.id} className="badge badge-secondary">{p.key}</span>
                      ))}
                      {role.permissions.length === 0 && <span className="rbac-perm-desc">none</span>}
                    </div>
                  </td>
                  <td><span className="badge badge-secondary">{role.userCount}</span></td>
                  <td>
                    {/* Can't delete a role that still has users — mirror of the
                        server's ROLE_IN_USE 409, checked client-side for instant
                        feedback (same as department employeeCount > 0). */}
                    <Can permission="user:manage" fallback={<button disabled className="btn-disabled">Delete</button>}>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={role.userCount > 0}
                        title={role.userCount > 0 ? 'Reassign users before deleting' : undefined}
                        onClick={() => setDeleting(role)}
                      >
                        Delete
                      </Button>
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

      {/* Create role modal */}
      <Modal open={formOpen} title="Add Role" onClose={() => setFormOpen(false)} size="sm">
        <form onSubmit={handleCreate} noValidate className="employee-form">
          <div className="form-group">
            <label htmlFor={`${formId}-name`}>Role Name *</label>
            <input
              id={`${formId}-name`}
              type="text"
              className="form-input"
              placeholder="e.g., auditor"
              autoComplete="off"
              {...register('name')}
              aria-invalid={!!errors.name}
            />
            {errors.name && <span className="err" role="alert">{errors.name.message}</span>}
          </div>
          <div className="form-group">
            <label htmlFor={`${formId}-description`}>Description</label>
            <input
              id={`${formId}-description`}
              type="text"
              className="form-input"
              placeholder="What can this role do?"
              {...register('description')}
              aria-invalid={!!errors.description}
            />
            {errors.description && <span className="err" role="alert">{errors.description.message}</span>}
          </div>
          <div className="form-actions">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button type="submit">Add Role</Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={!!deleting}
        message={`Delete role "${deleting?.name ?? ''}"? Its permission grants are removed with it.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
        confirmLabel="Delete"
        confirmVariant="danger"
      />
    </section>
  );
}
