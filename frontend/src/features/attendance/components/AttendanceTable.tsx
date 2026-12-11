import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import { StatusBadge } from '@shared/components/StatusBadge';
import type { AttendanceRecord } from '../types';

// CONCEPT: AttendanceTable - Presentational Component
// What it does: Renders the attendance list. No data fetching or state —
// everything arrives via props. Reusable in dashboards or reports later.
// Hours are computed server-side (workingHours) and always fresh.
interface AttendanceTableProps {
  records: AttendanceRecord[];
  isLoading?: boolean;
  isFetching?: boolean;
  emptyMessage?: string;
}

export function AttendanceTable({
  records,
  isLoading,
  isFetching,
  emptyMessage = 'No attendance records found.'
}: AttendanceTableProps) {
  if (isLoading) {
    return (
      <div className="table-loading">
        <LoadingSpinner size="lg" />
        <p>Loading attendance records...</p>
      </div>
    );
  }

  if (records.length === 0) {
    return <div className="table-empty">{emptyMessage}</div>;
  }

  return (
    <div className="table-container">
      <table className="employee-table" role="grid" aria-label="Attendance records">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Employee</th>
            <th scope="col">Date</th>
            <th scope="col">Status</th>
            <th scope="col">Check In</th>
            <th scope="col">Check Out</th>
            <th scope="col">Hours</th>
          </tr>
        </thead>
        <tbody>
          {records.map(record => (
            <tr key={record.id}>
              <td>{record.id}</td>
              <td>
                <strong>{record.employeeName}</strong>
                <br />
                <span className="rbac-perm-desc">#{record.employeeId}</span>
              </td>
              <td><time dateTime={record.date}>{record.date}</time></td>
              <td><StatusBadge status={record.status} /></td>
              <td>{record.checkIn ?? <span className="rbac-perm-desc">—</span>}</td>
              <td>{record.checkOut ?? <span className="rbac-perm-desc">—</span>}</td>
              <td>
                <span className="badge badge-secondary">{record.hours} h</span>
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
