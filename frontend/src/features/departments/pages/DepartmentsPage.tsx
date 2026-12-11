import { useState, useCallback } from 'react';
import { useDepartments, useDepartmentMutations } from '../hooks/useDepartments';
import { DepartmentTable } from '../components/DepartmentTable';
import { DepartmentForm } from '../components/DepartmentForm';
import { Modal } from '@shared/components/Modal';
import { ConfirmationDialog } from '@shared/components/ConfirmationDialog';
import { Button } from '@shared/components/Button';
import { Can } from '@features/auth/components/Can';
import { getApiErrorMessage } from '@shared/utils/apiError';
import type { DepartmentWithCount } from '../types';
import { departmentFormSchema, type DepartmentFormData } from '../schemas';
import toast from 'react-hot-toast';

// CONCEPT: Departments Page - Main Container
// What it does: Orchestrates the department list and CRUD modals.
// Why simpler than EmployeesPage: A small reference list (a handful of rows).
// No search/pagination needed — the backend returns them all in one call.
// The SAME architectural layers are still present (query hook + mutations +
// presentational table + RHF form + modals), which is the point: the pattern
// scales down as well as up.
//
// CONCEPT: Permission-Gated Page Access
// The route (/app/departments) is only reachable with `department:view`,
// enforced by the router guard. Inside the page, finer-grained `Can` checks
// hide/gate each action (create/edit/delete). Defense in depth: even if a
// user reached this page, the API would still reject unauthorized writes.

export function DepartmentsPage() {
  const { data, isLoading, isFetching, error, refetch } = useDepartments({ sort: 'id', order: 'asc' });
  const { create, update, delete: deleteMutation } = useDepartmentMutations();

  // Modal state - same shape as EmployeesPage
  const [formOpen, setFormOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<DepartmentWithCount | null>(null);
  const [deletingDepartment, setDeletingDepartment] = useState<DepartmentWithCount | null>(null);

  const departments = data?.data || [];

  // Handlers
  const handleAdd = useCallback(() => {
    setEditingDepartment(null);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback((dept: DepartmentWithCount) => {
    setEditingDepartment(dept);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((dept: DepartmentWithCount) => {
    setDeletingDepartment(dept);
  }, []);

  // CONCEPT: Typed Submit Data
  // RHF's handleSubmit hands us the parsed output of the Zod schema, so we can
  // narrow the loose `DepartmentFormData` (all-optional shape) to what create
  // actually requires by parsing once more with the create schema.
  const handleFormSubmit = useCallback(async (data: DepartmentFormData) => {
    try {
      if (editingDepartment) {
        await update.mutateAsync({ id: editingDepartment.id!, data });
      } else {
        await create.mutateAsync(departmentFormSchema.required({ name: true }).parse(data));
      }
      setFormOpen(false);
      setEditingDepartment(null);
    } catch {
      // Error handled by mutation onError (toast + rollback)
    }
  }, [editingDepartment, create, update]);

  const confirmDelete = useCallback(async () => {
    if (!deletingDepartment) return;
    // Double-check on the client too. The server is the source of truth and
    // returns 409 HAS_EMPLOYEES if the department is referenced, but refusing
    // here gives instant feedback without a round-trip.
    if (deletingDepartment.employeeCount > 0) {
      toast.error(`Cannot delete "${deletingDepartment.name}" — ${deletingDepartment.employeeCount} employee(s) still assigned.`);
      setDeletingDepartment(null);
      return;
    }
    try {
      await deleteMutation.mutateAsync(deletingDepartment.id!);
      setDeletingDepartment(null);
    } catch {
      // Error handled by mutation onError
    }
  }, [deletingDepartment, deleteMutation]);

  if (error) {
    return (
      <div className="page">
        <header className="page-header">
          <h1>Departments</h1>
          <p className="page-subtitle">Manage departments</p>
        </header>
        <div className="error-state" role="alert">
          <h2>Failed to load departments</h2>
          <p>{getApiErrorMessage(error, 'Unknown error')}</p>
          <Button onClick={() => refetch()}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <div className="header-left">
          <h1>Departments</h1>
          <p className="page-subtitle">Manage departments</p>
        </div>
        <div className="header-right">
          <Can permission="department:create">
            <Button onClick={handleAdd}>+ Add Department</Button>
          </Can>
        </div>
      </header>

      <div className="results-info">
        Showing {departments.length} department{departments.length !== 1 ? 's' : ''}
      </div>

      <DepartmentTable
        departments={departments}
        isLoading={isLoading}
        isFetching={isFetching}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Add/Edit Modal - one Modal, two modes (same as EmployeesPage) */}
      <Modal
        open={formOpen}
        title={editingDepartment ? 'Edit Department' : 'Add Department'}
        onClose={() => { setFormOpen(false); setEditingDepartment(null); }}
        size="sm"
      >
        <DepartmentForm
          initialData={editingDepartment ? { name: editingDepartment.name } : undefined}
          onSubmit={handleFormSubmit}
          onCancel={() => { setFormOpen(false); setEditingDepartment(null); }}
          isSubmitting={create.isPending || update.isPending}
          submitLabel={editingDepartment ? 'Update' : 'Add'}
        />
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={!!deletingDepartment}
        message={`Delete department "${deletingDepartment?.name ?? ''}"? This cannot be undone.`}
        onConfirm={confirmDelete}
        onCancel={() => setDeletingDepartment(null)}
        confirmLabel="Delete"
        confirmVariant="danger"
      />
    </div>
  );
}
