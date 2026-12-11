import type { PermissionAuditEntry } from '../types';

// CONCEPT: Audit Logs section
// What it does: Read-only list of permission changes saved from the
// Permission Matrix (persisted in localStorage by auditLog.ts). Each row is
// ONE permission whose grant state changed in a save: role, permission key,
// previous value, new value, and when it was saved.

interface AuditLogsPanelProps {
  logs: PermissionAuditEntry[];
}

function formatValue(value: boolean): string {
  return value ? 'Granted' : 'Not granted';
}

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? timestamp : date.toLocaleString();
}

export function AuditLogsPanel({ logs }: AuditLogsPanelProps) {
  return (
    <section className="rbac-panel rbac-audit-panel" aria-labelledby="rbac-audit-logs-heading">
      <div className="rbac-panel-header">
        <h2 id="rbac-audit-logs-heading">Audit Logs</h2>
        {logs.length > 0 && (
          <span className="badge badge-secondary">
            {logs.length} entr{logs.length === 1 ? 'y' : 'ies'}
          </span>
        )}
      </div>

      {logs.length === 0 ? (
        <p className="rbac-audit-empty">
          No saved permission changes yet. Save a change in the Permission Matrix to record it here.
        </p>
      ) : (
        <div className="table-container">
          <table className="employee-table rbac-audit-table" aria-label="Permission audit logs">
            <thead>
              <tr>
                <th scope="col">Timestamp</th>
                <th scope="col">Role</th>
                <th scope="col">Permission</th>
                <th scope="col">Previous value</th>
                <th scope="col">New value</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id}>
                  <td>
                    <time dateTime={log.timestamp}>{formatTimestamp(log.timestamp)}</time>
                  </td>
                  <td>{log.role}</td>
                  <td className="rbac-perm-key">
                    <code>{log.permissionKey}</code>
                  </td>
                  <td>
                    <span className={log.previousValue ? 'badge status-active' : 'badge badge-secondary'}>
                      {formatValue(log.previousValue)}
                    </span>
                  </td>
                  <td>
                    <span className={log.newValue ? 'badge status-active' : 'badge badge-secondary'}>
                      {formatValue(log.newValue)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
