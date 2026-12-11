import { useState, useCallback, useMemo } from 'react';
import { useDebouncedValue } from '@shared/hooks/useDebouncedValue';
import { useDeferredValue } from 'react';
import { useEmployees, useEmployeeMutations } from '../hooks/useEmployees';
import { useDepartments } from '@features/departments/hooks/useDepartments';
import { EmployeeTable } from '../components/EmployeeTable';
import { EmployeeForm } from '../components/EmployeeForm';
import { Pagination } from '@shared/components/Pagination';
import { Modal } from '@shared/components/Modal';
import { ConfirmationDialog } from '@shared/components/ConfirmationDialog';
import { Button } from '@shared/components/Button';
import { Input } from '@shared/components/Input';
import { Can } from '@features/auth/components/Can';
import { getApiErrorMessage } from '@shared/utils/apiError';
import type { Employee, EmployeeQueryParams } from '../types';

// CONCEPT: Employee Page - Main Container
// What it does: Orchestrates employee list, search, filters, pagination, and CRUD modals.
// Why we use it: Single page component that composes all employee features.
// State management:
//   - TanStack Query handles server state (employees list, mutations)
//   - Local state handles UI (search, filters, modals, form mode)

export function EmployeesPage() {
  // URL state for shareable/bookmarkable filters
  const [query, setQuery] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState<'' | 'active' | 'inactive'>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<'name' | 'email' | 'departmentId' | 'designation' | 'joiningDate' | 'status'>('name');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');

  // CONCEPT: Debounced Search with useDeferredValue
  // What it does: Delays search API calls while keeping UI responsive.
  // Why we use it:
  //   - useDebouncedValue: Waits 300ms after user stops typing before updating
  //   - useDeferredValue: Lets React prioritize rendering over search computation
  //   - Combined: No jank during typing, no excessive API calls
  const debouncedQuery = useDebouncedValue(query, 300);
  const deferredQuery = useDeferredValue(debouncedQuery);

  // Build query params for TanStack Query
  // CONCEPT: Query Key Parameters
  // What it does: All filter/pagination params included in query key.
  // Why we use it: Different params = different cache entries = correct data per filter.
  // If we didn't include params in key, changing filters would show stale cached data.
  const queryParams: EmployeeQueryParams = useMemo(() => ({
    q: deferredQuery || undefined,
    departmentId: departmentId ? Number(departmentId) : undefined,
    status: status || undefined,
    page,
    limit: pageSize,
    sort,
    order
  }), [deferredQuery, departmentId, status, page, pageSize, sort, order]);

  // CONCEPT: Reference Data for Filters
  // The department <select> filter is fed by the departments hook instead of
  // hardcoded options — same cache entry as the form and table use.
  const { data: departmentsData } = useDepartments({ sort: 'name', order: 'asc' });
  // Memoized so the derived Map below has a stable dependency.
  const departments = useMemo(() => departmentsData?.data ?? [], [departmentsData]);

  // CONCEPT: useMemo for Derived Data
  // Builds an id -> name Map from the departments cache. A Map lookup is O(1)
  // per row, so rendering 100 employees costs 100 lookups, not 100 array scans.
  const departmentNames = useMemo(() => {
    const map = new Map<number, string>();
    for (const d of departments) {
      if (d.id != null) map.set(d.id, d.name);
    }
    return map;
  }, [departments]);

  // TanStack Query hooks
  const { data, isLoading, isFetching, error, refetch } = useEmployees(queryParams);
  const { create, update, delete: deleteMutation } = useEmployeeMutations();

  // Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [viewingEmployee, setViewingEmployee] = useState<Employee | null>(null);
  const [deletingEmployee, setDeletingEmployee] = useState<Employee | null>(null);

  // Handlers
  const handleAdd = useCallback(() => {
    setEditingEmployee(null);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback((employee: Employee) => {
    setEditingEmployee(employee);
    setFormOpen(true);
  }, []);

  const handleView = useCallback((employee: Employee) => {
    setViewingEmployee(employee);
  }, []);

  const handleDelete = useCallback((employee: Employee) => {
    setDeletingEmployee(employee);
  }, []);

  // CONCEPT: Mutation Submit Handler
  // What it does: Calls appropriate mutation based on edit vs create mode.
  // Why we use it: Single submit handler for both create and update.
  // The mutations handle optimistic updates, cache invalidation, and toasts.
  const handleFormSubmit = useCallback(async (data: Omit<Employee, 'id'> & { id?: number }) => {
    try {
      if (editingEmployee) {
        await update.mutateAsync({ id: editingEmployee.id!, data });
      } else {
        await create.mutateAsync(data);
      }
      setFormOpen(false);
      setEditingEmployee(null);
    } catch {
      // Error handled by mutation onError (toast + rollback)
    }
  }, [editingEmployee, create, update]);

  const confirmDelete = useCallback(async () => {
    if (deletingEmployee) {
      try {
        await deleteMutation.mutateAsync(deletingEmployee.id!);
        setDeletingEmployee(null);
      } catch {
        // Error handled by mutation onError
      }
    }
  }, [deletingEmployee, deleteMutation]);

  // Sort handler — clicking the active column flips direction,
  // clicking a different column sorts by it ascending.
  const handleSort = useCallback((field: NonNullable<EmployeeQueryParams['sort']>) => {
    setSort(prev => (prev === field ? prev : field));
    setOrder(prev => (sort === field ? (prev === 'asc' ? 'desc' : 'asc') : 'asc'));
    setPage(1); // Reset to first page on sort change
  }, [sort]);

  const employees = data?.data || [];
  const total = data?.meta?.total || 0;
  const totalPages = data?.meta?.totalPages || 1;

  // Error handling
  if (error) {
    // CONCEPT: Error Boundary Alternative
    // What it does: Displays error in the component instead of crashing.
    // Why we use it: TanStack Query doesn't throw by default; we handle error in component.
    return (
      <div className="page">
        <header className="page-header">
          <h1>Employees</h1>
          <p className="page-subtitle">Manage employee records</p>
        </header>
        <div className="error-state" role="alert">
          <h2>Failed to load employees</h2>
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
          <h1>Employees</h1>
          <p className="page-subtitle">Manage employee records</p>
        </div>
        <div className="header-right">
          <Can permission="employee:create">
            <Button onClick={handleAdd}>+ Add Employee</Button>
          </Can>
        </div>
      </header>

      {/* Toolbar: Search, Filters, Sort */}
      <div className="toolbar">
        <div className="search-group">
          <label htmlFor="employee-search" className="sr-only">Search employees</label>
          <Input
            id="employee-search"
            type="search"
            placeholder="Search name or email…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1); // Reset to first page on search
            }}
            className="search-input"
          />
        </div>

        <select
          value={departmentId}
          onChange={(e) => { setDepartmentId(e.target.value); setPage(1); }}
          className="filter-select"
          aria-label="Filter by department"
        >
          <option value="">All Departments</option>
          {departments.map((dept) => (
            <option key={dept.id} value={dept.id}>{dept.name}</option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value as '' | 'active' | 'inactive'); setPage(1); }}
          className="filter-select"
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Results info */}
      <div className="results-info">
        Showing {employees.length} of {total} employee{total !== 1 ? 's' : ''}
      </div>

      {/* Employee Table */}
      <EmployeeTable
        employees={employees}
        departmentNames={departmentNames}
        isLoading={isLoading}
        isFetching={isFetching}
        onView={handleView}
        onEdit={handleEdit}
        onDelete={handleDelete}
        sort={sort}
        order={order}
        onSort={handleSort}
        emptyMessage={deferredQuery || departmentId || status 
          ? 'No employees match your filters.' 
          : 'No employees found. Add your first employee!'}
      />

      {/* Pagination */}
      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={setPage}
        isLoading={isLoading}
        showPageSize
        pageSize={pageSize}
        onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        totalItems={total}
      />

      {/* Add/Edit Modal */}
      <Modal
        open={formOpen}
        title={editingEmployee ? 'Edit Employee' : 'Add Employee'}
        onClose={() => { setFormOpen(false); setEditingEmployee(null); }}
        size="lg"
      >
        <EmployeeForm
          initialData={editingEmployee || undefined}
          onSubmit={handleFormSubmit}
          onCancel={() => { setFormOpen(false); setEditingEmployee(null); }}
          isSubmitting={create.isPending || update.isPending}
          submitLabel={editingEmployee ? 'Update' : 'Add'}
        />
      </Modal>

      {/* View Modal */}
      <Modal
        open={!!viewingEmployee}
        title={viewingEmployee?.name ?? ''}
        onClose={() => setViewingEmployee(null)}
      >
        {viewingEmployee && (
          <div className="employee-details">
            <dl>
              <dt>Email</dt>
              <dd>{viewingEmployee.email}</dd>
              <dt>Phone</dt>
              <dd>{viewingEmployee.phone || '—'}</dd>
              <dt>Department</dt>
              <dd>{departmentNames.get(viewingEmployee.departmentId) ?? '—'}</dd>
              <dt>Designation</dt>
              <dd>{viewingEmployee.designation}</dd>
              <dt>Joining Date</dt>
              <dd>{viewingEmployee.joiningDate}</dd>
              <dt>Status</dt>
              <dd>{viewingEmployee.status}</dd>
              <dt>Skills</dt>
              <dd>{viewingEmployee.skills?.join(', ') || '—'}</dd>
            </dl>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={!!deletingEmployee}
        message={`Delete ${deletingEmployee?.name ?? 'this employee'}? This cannot be undone.`}
        onConfirm={confirmDelete}
        onCancel={() => setDeletingEmployee(null)}
        confirmLabel="Delete"
        confirmVariant="danger"
      />
    </div>
  );
}