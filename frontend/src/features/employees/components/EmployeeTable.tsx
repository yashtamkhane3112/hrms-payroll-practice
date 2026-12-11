import { StatusBadge } from '@shared/components/StatusBadge';
import { Button } from '@shared/components/Button';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import type { Employee, EmployeeQueryParams } from '../types';
import { Can } from '@features/auth/components/Can';

type SortField = NonNullable<EmployeeQueryParams['sort']>;

interface EmployeeTableProps {
  employees: Employee[];
  // CONCEPT: ID-to-Name Lookup Passed as Props
  // Employees store departmentId (a number). The table resolves it to a human
  // readable name using this Map, built once by the page from the departments
  // cache. Keeping the table presentational: no fetching inside it — the page
  // owns all server state, the table just renders what it receives.
  // The ?? '' fallback shows a dash if a department was deleted between fetches.
  departmentNames: Map<number, string>;
  isLoading?: boolean;
  isFetching?: boolean;
  onView?: (employee: Employee) => void;
  onEdit?: (employee: Employee) => void;
  onDelete?: (employee: Employee) => void;
  sort?: SortField;
  order?: 'asc' | 'desc';
  onSort?: (field: SortField) => void;
  emptyMessage?: string;
}

function SortHeader({
  label,
  field,
  sort,
  order,
  onSort,
}: {
  label: string;
  field: SortField;
  sort?: SortField;
  order?: 'asc' | 'desc';
  onSort?: (field: SortField) => void;
}) {
  if (!onSort) return <>{label}</>;
  const active = sort === field;
  const indicator = active ? (order === 'asc' ? '▲' : '▼') : '↕';
  return (
    <button
      type="button"
      className={`sort-header${active ? ' active' : ''}`}
      onClick={() => onSort(field)}
      aria-label={`Sort by ${label}${active ? ` (${order === 'asc' ? 'ascending' : 'descending'})` : ''}`}
    >
      {label} <span aria-hidden="true">{indicator}</span>
    </button>
  );
}

export function EmployeeTable({
  employees,
  departmentNames,
  isLoading,
  isFetching,
  onView,
  onEdit,
  onDelete,
  sort,
  order,
  onSort,
  emptyMessage = 'No employees found.'
}: EmployeeTableProps) {
  // CONCEPT: Conditional Loading States
  // What it does: Shows different UI for initial load vs background fetch.
  // Why we use it:
  //   - isLoading: True only during initial fetch (no data yet)
  //   - isFetching: True during ANY fetch (including background refetches)
  //   - This prevents layout shift when background refetching
  if (isLoading) {
    return (
      <div className="table-loading">
        <LoadingSpinner size="lg" />
        <p>Loading employees...</p>
      </div>
    );
  }

  if (employees.length === 0) {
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
            <th scope="col"><SortHeader label="Name" field="name" sort={sort} order={order} onSort={onSort} /></th>
            <th scope="col"><SortHeader label="Email" field="email" sort={sort} order={order} onSort={onSort} /></th>
            <th scope="col"><SortHeader label="Department" field="departmentId" sort={sort} order={order} onSort={onSort} /></th>
            <th scope="col"><SortHeader label="Designation" field="designation" sort={sort} order={order} onSort={onSort} /></th>
            <th scope="col"><SortHeader label="Status" field="status" sort={sort} order={order} onSort={onSort} /></th>
            <th scope="col"><SortHeader label="Joined" field="joiningDate" sort={sort} order={order} onSort={onSort} /></th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => (
            <tr key={employee.id}>
              <td>
                <div className="employee-name-cell">
                  <span className="avatar">{employee.name.charAt(0)}</span>
                  <span>{employee.name}</span>
                </div>
              </td>
              <td>{employee.email}</td>
              <td>{departmentNames.get(employee.departmentId) ?? '—'}</td>
              <td>{employee.designation}</td>
              <td>
                <StatusBadge status={employee.status} />
              </td>
              <td>{employee.joiningDate}</td>
              <td>
                <div className="actions-cell">
                  <Can permission="employee:view" fallback={<button disabled className="btn-disabled">View</button>}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onView?.(employee)}
                      aria-label={`View ${employee.name}`}
                    >
                      View
                    </Button>
                  </Can>
                  <Can permission="employee:edit" fallback={<button disabled className="btn-disabled">Edit</button>}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit?.(employee)}
                      aria-label={`Edit ${employee.name}`}
                    >
                      Edit
                    </Button>
                  </Can>
                  <Can permission="employee:delete" fallback={<button disabled className="btn-disabled">Delete</button>}>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => onDelete?.(employee)}
                      aria-label={`Delete ${employee.name}`}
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

      {/* Background fetch indicator */}
      {isFetching && !isLoading && (
        <div className="background-fetch-indicator" aria-live="polite">
          <LoadingSpinner size="sm" />
          <span>Updating...</span>
        </div>
      )}
    </div>
  );
}