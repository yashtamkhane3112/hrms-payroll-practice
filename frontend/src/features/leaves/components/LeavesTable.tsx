import { Button } from '@shared/components/Button';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import { StatusBadge } from '@shared/components/StatusBadge';
import type { LeaveRecord } from '../types';

// CONCEPT: LeavesTable - Presentational Component
// What it does: Renders the leave list. Actions (approve/reject) are invoked
// via callbacks so the page owns permissions and mutation logic.
// StatusBadge gives consistent coloring: pending=yellow, approved=blue,
// rejected=red.

interface LeavesTableProps {
  records: LeaveRecord[];
  isLoading?: boolean;
  isFetching?: boolean;
  onApprove?: (id: number) => void;
  onReject?: (id: number) => void;
  emptyMessage?: string;
  approvingId?: number | null;
}

export function LeavesTable({
  records,
  isLoading,
  isFetching,
  onApprove,
  onReject,
  emptyMessage = 'No leave requests found.',
  approvingId = null
}: LeavesTableProps) {
  if (isLoading) {
    return (
      <div className="table-loading">
        <LoadingSpinner size="lg" />
        <p>Loading leave requests…</p>
      </div>
    );
  }

  if (records.length === 0) {
    return <div className="table-empty">{emptyMessage}</div>;
  }

  return (
    <div className="table-container">
      <table className="employee-table" role="grid" aria-label="Leave requests">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Employee</th>
            <th scope="col">Type</th>
            <th scope="col">Start</th>
            <th scope="col">End</th>
            <th scope="col">Status</th>
            <th scope="col">Reason</th>
            {onApprove || onReject ? (<th scope="col"><span className="sr-only">Actions</span></th>) : null}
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
              <td>{record.type}</td>
              <td><time dateTime={record.startDate}>{record.startDate}</time></td>
              <td><time dateTime={record.endDate}>{record.endDate}</time></td>
              <td><StatusBadge status={record.status} /></td>
              <td className="leave-reason">{record.reason}</td>
              {onApprove || onReject ? (
                <td>
                  {record.status === 'pending' ? (
                    <>
                      {onApprove && (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={approvingId === record.id}
                          onClick={() => onApprove(record.id)}
                        >
                          {approvingId === record.id ? <LoadingSpinner size="sm" /> : 'Approve'}
                        </Button>
                      )}
                      {onReject && (
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={approvingId === record.id}
                          onClick={() => onReject(record.id)}
                        >
                          {approvingId === record.id ? <LoadingSpinner size="sm" /> : 'Reject'}
                        </Button>
                      )}
                    </>
                  ) : (
                    <span className="rbac-perm-desc">{record.status}</span>
                  )}
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>

      {isFetching && !isLoading && (
        <div className="background-fetch-indicator" aria-live="polite">
          <LoadingSpinner size="sm" />
          <span>Updating…</span>
        </div>
      )}
    </div>
  );
}
