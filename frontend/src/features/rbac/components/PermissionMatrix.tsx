import { useMemo, useState } from 'react';
import { Button } from '@shared/components/Button';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import { Can } from '@features/auth/components/Can';
import { appendPermissionAuditLogs, readPermissionAuditLogs } from '../auditLog';
import { AuditLogsPanel } from './AuditLogsPanel';
import type { PermissionAuditEntry, RbacPermission, RbacRole } from '../types';

// CONCEPT: Permission Matrix (single-role editor)
// What it does: A role dropdown selects ONE role; the table then shows only
// that role's permissions. Rows are resources (Attendance, Employee, Leave…),
// columns are the individual permissions in a fixed order, grouped under a
// resource header row so each column only shows its action part
// (attendance:view:own -> "view:own" under Attendance; the full key stays in
// the header title + visually-hidden text). A checkbox sits in the cell
// where a resource row meets one of its own permission columns. Cells where
// the column belongs to another resource are empty — each permission is
// edited exactly once, in its resource row.
// Search filters which columns render (display only — hidden permissions keep
// their draft state and still save); each resource row has Select all /
// Clear all applying to that resource's visible permissions in one click.
//
// Why the save still targets a role: grants persist PER ROLE
// (PUT /roles/:id/permissions via setRolePermissions); users inherit them by
// being assigned roles. Editing here therefore writes the selected role's
// full permission set (replace-set semantics, unchanged).
//
// Unsaved edits are kept per role while switching the dropdown, Reset
// discards them back to the saved values (and never audits), and a
// successful Save appends one localStorage audit entry per changed
// permission (see auditLog.ts).

interface PermissionMatrixProps {
  roles: RbacRole[];
  permissions: RbacPermission[];
  isLoading: boolean;
  isFetching: boolean;
  onSave: (roleId: number, permissionIds: number[]) => Promise<void>;
}

// Fixed column order for the known permission keys. Keys returned by the API
// that are not listed here are appended after the known ones (alphabetical),
// so newly created permissions still appear instead of vanishing.
const ORDERED_PERMISSION_KEYS = [
  'attendance:edit',
  'attendance:view',
  'attendance:view:own',
  'dashboard:view',
  'department:create',
  'department:delete',
  'department:edit',
  'department:view',
  'employee:create',
  'employee:delete',
  'employee:edit',
  'employee:view',
  'employee:view:own',
  'leave:apply',
  'leave:approve',
  'leave:reject',
  'leave:view',
  'leave:view:own',
  'payroll:process',
  'payroll:view',
  'payroll:view:own',
  'profile:edit',
  'report:export',
  'settings:view',
  'user:manage',
] as const;

// Resource rows, in display order. A permission belongs to the resource
// before its first colon (attendance:view:own -> Attendance).
const PERMISSION_RESOURCES: { key: string; label: string }[] = [
  { key: 'attendance', label: 'Attendance' },
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'department', label: 'Department' },
  { key: 'employee', label: 'Employee' },
  { key: 'leave', label: 'Leave' },
  { key: 'payroll', label: 'Payroll' },
  { key: 'profile', label: 'Profile' },
  { key: 'report', label: 'Report' },
  { key: 'settings', label: 'Settings' },
  { key: 'user', label: 'User' },
];

function resourceKeyFor(permissionKey: string): string {
  return permissionKey.split(':')[0];
}

// The part after the resource, shown in the grouped column headers:
// attendance:view:own -> "view:own", department:create -> "create".
function actionFor(permissionKey: string): string {
  return permissionKey.split(':').slice(1).join(':');
}

function labelForResource(resourceKey: string): string {
  return resourceKey.charAt(0).toUpperCase() + resourceKey.slice(1);
}

export function PermissionMatrix({ roles, permissions, isLoading, isFetching, onSave }: PermissionMatrixProps) {
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [draftByRole, setDraftByRole] = useState<Record<number, number[]>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [auditLogs, setAuditLogs] = useState<PermissionAuditEntry[]>(() => readPermissionAuditLogs());
  const [searchQuery, setSearchQuery] = useState('');

  // Columns: known keys in the fixed order (only those the API returned),
  // then any other keys alphabetically.
  const orderedPermissions = useMemo(() => {
    const byKey = new Map(permissions.map(p => [p.key, p]));
    const known = ORDERED_PERMISSION_KEYS
      .map(key => byKey.get(key))
      .filter((p): p is RbacPermission => p !== undefined);
    const extras = permissions
      .filter(p => !(ORDERED_PERMISSION_KEYS as readonly string[]).includes(p.key))
      .sort((a, b) => a.key.localeCompare(b.key));
    return [...known, ...extras];
  }, [permissions]);

  // Rows: the nine known resources, plus a row for any extra permission's
  // resource so its checkbox still has an intersection cell.
  const resourceRows = useMemo(() => {
    const rows = PERMISSION_RESOURCES.map(r => ({ key: r.key, label: r.label }));
    const knownKeys = new Set(rows.map(r => r.key));
    for (const permission of orderedPermissions) {
      const key = resourceKeyFor(permission.key);
      if (!knownKeys.has(key)) {
        knownKeys.add(key);
        rows.push({ key, label: labelForResource(key) });
      }
    }
    return rows;
  }, [orderedPermissions]);

  // Columns grouped contiguously by resource (in resource-row order) so the
  // two-row header can span each resource's columns with one <th colSpan>.
  // For the known keys this is exactly ORDERED_PERMISSION_KEYS order; extra
  // keys move under their own resource group instead of trailing at the end.
  const groupedPermissions = useMemo(
    () =>
      resourceRows.flatMap(resource =>
        orderedPermissions.filter(p => resourceKeyFor(p.key) === resource.key)
      ),
    [orderedPermissions, resourceRows]
  );

  // Search filter (display only): matches against the FULL permission key, so
  // "attendance", "view" and "view:own" all work. Hidden permissions keep
  // their draft state and are still included in Save/Reset/audit diffs —
  // filtering only changes which columns/rows render.
  const visiblePermissions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return query === ''
      ? groupedPermissions
      : groupedPermissions.filter(p => p.key.toLowerCase().includes(query));
  }, [groupedPermissions, searchQuery]);
  const visibleResourceRows = useMemo(
    () => resourceRows.filter(r => visiblePermissions.some(p => resourceKeyFor(p.key) === r.key)),
    [resourceRows, visiblePermissions]
  );

  // The selected role: the dropdown choice if it still exists, otherwise the
  // admin role, otherwise the first role.
  const selectedRole =
    roles.find(r => r.id === selectedRoleId) ??
    roles.find(r => r.name === 'admin') ??
    roles[0] ??
    null;

  // Saved (server) permission ids for the selected role.
  const serverPermissionIds = useMemo(
    () =>
      selectedRole
        ? permissions.filter(p => p.roleIds.includes(selectedRole.id)).map(p => p.id)
        : [],
    [permissions, selectedRole]
  );
  const serverIdSet = useMemo(() => new Set(serverPermissionIds), [serverPermissionIds]);

  // Draft (unsaved) ids for the selected role; falls back to the saved ids
  // when this role has no pending edits.
  const draftIds = selectedRole
    ? (draftByRole[selectedRole.id] ?? serverPermissionIds)
    : [];
  const draftIdSet = new Set(draftIds);

  const isDirty =
    selectedRole !== null &&
    (draftIds.length !== serverPermissionIds.length ||
      draftIds.some(id => !serverIdSet.has(id)));

  function togglePermission(permissionId: number) {
    if (!selectedRole) return;
    setDraftByRole(prev => {
      const current = prev[selectedRole.id] ?? serverPermissionIds;
      const next = current.includes(permissionId)
        ? current.filter(id => id !== permissionId)
        : [...current, permissionId];
      return { ...prev, [selectedRole.id]: next };
    });
  }

  // Select all / Clear all for one resource row (e.g. every Attendance
  // permission) in a single click. Applies to that resource's VISIBLE
  // permissions — with a search active, only the matching columns toggle.
  function toggleResource(resourceKey: string) {
    if (!selectedRole) return;
    const targets = visiblePermissions.filter(p => resourceKeyFor(p.key) === resourceKey);
    if (targets.length === 0) return;
    const allChecked = targets.every(p => draftIdSet.has(p.id));
    setDraftByRole(prev => {
      const current = new Set(prev[selectedRole.id] ?? serverPermissionIds);
      targets.forEach(p => {
        if (allChecked) current.delete(p.id);
        else current.add(p.id);
      });
      return { ...prev, [selectedRole.id]: [...current] };
    });
  }

  // Reset discards the selected role's unsaved edits. It writes nothing to
  // the API and creates no audit entries.
  function handleReset() {
    if (!selectedRole) return;
    setDraftByRole(prev => {
      const next = { ...prev };
      delete next[selectedRole.id];
      return next;
    });
  }

  async function handleSave() {
    if (!selectedRole || isSaving) return;
    // Same replace-set payload as before: every checked permission id for
    // the role, in column order.
    const nextIds = groupedPermissions
      .filter(p => draftIdSet.has(p.id))
      .map(p => p.id);

    setIsSaving(true);
    try {
      await onSave(selectedRole.id, nextIds);

      // Audit only after a successful save: one entry per permission whose
      // saved value actually changed.
      const timestamp = new Date().toISOString();
      const entries: PermissionAuditEntry[] = groupedPermissions
        .filter(p => serverIdSet.has(p.id) !== draftIdSet.has(p.id))
        .map(p => ({
          id: `${timestamp}:${selectedRole.id}:${p.id}`,
          roleId: selectedRole.id,
          role: selectedRole.name,
          permissionId: p.id,
          permissionKey: p.key,
          previousValue: serverIdSet.has(p.id),
          newValue: draftIdSet.has(p.id),
          timestamp,
        }));
      if (entries.length > 0) {
        setAuditLogs(appendPermissionAuditLogs(entries));
      }
    } catch {
      // The mutation already showed the API message; keep the edits so the
      // admin can retry, and write no audit entries for a failed save.
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="table-loading">
        <LoadingSpinner size="lg" />
        <p>Loading permission matrix...</p>
      </div>
    );
  }

  if (roles.length === 0 || permissions.length === 0) {
    return (
      <div className="table-empty">
        <p>Nothing to configure yet — create a role and a permission first.</p>
      </div>
    );
  }

  return (
    <>
      <section className="rbac-panel" aria-labelledby="rbac-permission-matrix-heading">
        <div className="rbac-panel-header rbac-matrix-toolbar">
          <h2 id="rbac-permission-matrix-heading">Permission Matrix</h2>
          <div className="rbac-matrix-controls">
            <div className="rbac-role-select-wrap">
              <label className="form-label" htmlFor="rbac-role-select">Role</label>
              <select
                id="rbac-role-select"
                className="form-select rbac-role-select"
                aria-label="Select role"
                value={selectedRole?.id ?? ''}
                onChange={e => setSelectedRoleId(Number(e.target.value))}
              >
                {roles.map(role => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="rbac-search-wrap">
              <label className="form-label" htmlFor="rbac-matrix-search">Search</label>
              <input
                id="rbac-matrix-search"
                type="search"
                className="form-input rbac-matrix-search"
                placeholder="attendance, view:own…"
                aria-label="Search permissions"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            {isDirty && (
              <span className="badge rbac-unsaved-indicator" role="status">
                Unsaved changes
              </span>
            )}

            <Can
              permission="user:manage"
              fallback={<span className="badge badge-secondary">read-only</span>}
            >
              <Button
                size="sm"
                variant="secondary"
                disabled={!isDirty || isSaving}
                onClick={handleReset}
              >
                Reset
              </Button>
              <Button
                size="sm"
                variant={isDirty ? 'primary' : 'ghost'}
                disabled={!isDirty || isSaving}
                onClick={() => void handleSave()}
              >
                {isSaving ? <LoadingSpinner size="sm" /> : isDirty ? 'Save changes' : 'Saved'}
              </Button>
            </Can>
          </div>
        </div>

        <div className="table-container">
          <table
            className="employee-table rbac-matrix"
            role="grid"
            aria-label={selectedRole ? `Permission matrix for role ${selectedRole.name}` : 'Role permission matrix'}
          >
            <thead>
              {/* Row 1: one group header per resource spanning its action
                  columns. Row 2: the action part only (attendance:view:own
                  -> "view:own"); the full key stays in the header title and
                  visually-hidden text. Grid structure is unchanged. */}
              <tr>
                <th scope="col" rowSpan={2} className="rbac-matrix-resource-header rbac-matrix-sticky">
                  Resource
                </th>
                {visibleResourceRows.map(resource => {
                  const count = visiblePermissions.filter(
                    p => resourceKeyFor(p.key) === resource.key
                  ).length;
                  if (count === 0) return null;
                  return (
                    <th key={resource.key} scope="colgroup" colSpan={count} className="rbac-matrix-group">
                      {resource.label}
                    </th>
                  );
                })}
              </tr>
              <tr>
                {visiblePermissions.map(permission => (
                  <th key={permission.id} scope="col" className="rbac-matrix-perm-header" title={permission.key}>
                    <span className="rbac-action-label">{actionFor(permission.key)}</span>
                    <span className="sr-only">{permission.key}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleResourceRows.map(resource => {
                const rowPermissions = visiblePermissions.filter(
                  p => resourceKeyFor(p.key) === resource.key
                );
                const allChecked =
                  rowPermissions.length > 0 &&
                  rowPermissions.every(p => draftIdSet.has(p.id));
                return (
                  <tr key={resource.key}>
                    <th scope="row" className="rbac-matrix-resource-cell rbac-matrix-sticky">
                      <span className="rbac-matrix-resource-line">
                      <span className="rbac-matrix-resource-name">{resource.label}</span>
                      <Can permission="user:manage">
                        {/* Just a square checkbox per resource: checked = all
                            selected, dash (indeterminate) = some selected,
                            empty = none. Clicking toggles select-all/clear-all
                            for this resource's visible permissions. */}
                        <input
                          type="checkbox"
                          className="rbac-select-all-checkbox"
                          checked={allChecked}
                          ref={el => {
                            if (el) {
                              el.indeterminate =
                                !allChecked && rowPermissions.some(p => draftIdSet.has(p.id));
                            }
                          }}
                          onChange={() => toggleResource(resource.key)}
                          aria-label={`${allChecked ? 'Clear all' : 'Select all'} ${resource.label} permissions`}
                          title={`${allChecked ? 'Clear all' : 'Select all'} ${resource.label} permissions`}
                        />
                      </Can>
                      </span>
                    </th>
                    {visiblePermissions.map(permission => {
                      // A checkbox only exists where the column's resource
                      // matches this row's resource.
                      if (resourceKeyFor(permission.key) !== resource.key || !selectedRole) {
                        return (
                          <td key={permission.id} className="rbac-matrix-empty-cell" aria-hidden="true">
                            <span>–</span>
                          </td>
                        );
                      }
                      const checked = draftIdSet.has(permission.id);
                      return (
                        <td key={permission.id} className="rbac-matrix-check-cell">
                          {/* aria-label spells out the grant in words ("Grant
                              employee:view to manager") so screen readers announce
                              intent, not just "checkbox". */}
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePermission(permission.id)}
                            aria-label={`${checked ? 'Revoke' : 'Grant'} ${permission.key} ${checked ? 'from' : 'to'} ${selectedRole.name}`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>

          {isFetching && !isLoading && (
            <div className="background-fetch-indicator" aria-live="polite">
              <LoadingSpinner size="sm" />
              <span>Updating...</span>
            </div>
          )}
        </div>

        {visiblePermissions.length === 0 && (
          <p className="rbac-matrix-no-results" role="status">
            No permissions match “{searchQuery.trim()}”.
          </p>
        )}
      </section>

      <AuditLogsPanel logs={auditLogs} />
    </>
  );
}
