import { Button } from '@shared/components/Button';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import type { DepartmentWithCount } from '../types';
import { Can } from '@features/auth/components/Can';

// CONCEPT: DepartmentTable - Presentational Component
// What it does: Renders the department list. No data fetching, no state —
// everything arrives via props. This keeps it reusable (e.g., inside modals
// or dashboards later) and easy to test.
// employeeCount comes from the server (computed at read time, so always fresh).

interface DepartmentTableProps {
  departments: DepartmentWithCount[];
  isLoading?: boolean;
  isFetching?: boolean;
  onEdit?: (department: DepartmentWithCount) => void;
  onDelete?: (department: DepartmentWithCount) => void;
  emptyMessage?: string;
}

export function DepartmentTable({
  departments,
  isLoading,
  isFetching,
  onEdit,
  onDelete,
  emptyMessage = 'No departments found.'
}: DepartmentTableProps) {
  // Same conditional loading states as EmployeeTable:
  // isLoading = initial load (no data yet); isFetching = background refetch.
  if (isLoading) {
    return (
      <div className="table-loading">
        <LoadingSpinner size="lg" />
        <p>Loading departments...</p>
      </div>
    );
  }

  if (departments.length === 0) {
    return (
      <div className="table-empty">
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="table-container">
      <table className="employee-table" role="grid">
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Name</th>
            <th scope="col">Employees</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {departments.map((dept) => (
            <tr key={dept.id}>
              <td>{dept.id}</td>
              <td>{dept.name}</td>
              <td>
                {/* employeeCount is a server-computed value (LEFT JOIN + COUNT
                    in production). Useful for the delete decision at a glance:
                    a row with count > 0 can't be deleted. */}
                <span className="badge badge-secondary">{dept.employeeCount}</span>
              </td>
              <td>
                <div className="actions-cell">
                  <Can permission="department:edit" fallback={<button disabled className="btn-disabled">Edit</button>}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit?.(dept)}
                      aria-label={`Edit ${dept.name}`}
                    >
                      Edit
                    </Button>
                  </Can>
                  <Can permission="department:delete" fallback={<button disabled className="btn-disabled">Delete</button>}>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => onDelete?.(dept)}
                      aria-label={`Delete ${dept.name}`}
                      disabled={dept.employeeCount > 0}
                      title={dept.employeeCount > 0 ? 'Reassign employees before deleting' : undefined}
                    >
                      Delete
                    </Button>
                  </Can>
                </div>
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
  );
}
