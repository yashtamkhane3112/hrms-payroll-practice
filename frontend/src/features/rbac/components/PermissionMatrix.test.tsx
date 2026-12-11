import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PermissionMatrix } from './PermissionMatrix';
import { PERMISSION_AUDIT_STORAGE_KEY } from '../auditLog';
import type { RbacRole, RbacPermission } from '../types';

// The matrix itself owns no auth logic; permissions are enforced by the API.
// Stub Can to render children so the Save/Reset buttons are visible in tests.
vi.mock('@features/auth/components/Can', () => ({
  Can: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

const ALL_KEYS = [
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
];

// roleIds per permission key: admin (1) holds employee:view + leave:apply;
// employee (2) holds attendance:view:own + employee:view:own + leave:apply.
const GRANTS: Record<string, number[]> = {
  'attendance:view:own': [2],
  'employee:view': [1],
  'employee:view:own': [2],
  'leave:apply': [1, 2],
  'payroll:view': [1],
  'payroll:view:own': [2],
};

const roles: RbacRole[] = [
  { id: 1, name: 'admin', permissions: [], userCount: 1 },
  { id: 2, name: 'employee', permissions: [], userCount: 2 },
];

// Deliberately NOT in column order: the component must order columns itself.
const permissions: RbacPermission[] = [...ALL_KEYS].reverse().map((key, i) => ({
  id: ALL_KEYS.length - i,
  key,
  description: key,
  roleIds: GRANTS[key] ?? [],
}));

function renderMatrix(onSave = vi.fn().mockResolvedValue(undefined)) {
  return {
    onSave,
    ...render(
      <PermissionMatrix
        roles={roles}
        permissions={permissions}
        isLoading={false}
        isFetching={false}
        onSave={onSave}
      />
    ),
  };
}

describe('PermissionMatrix', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders resource rows and permission-key columns in the fixed order (only the selected role)', () => {
    const { container } = renderMatrix();

    // Resource name spans (the cell also contains the Select all button).
    const rowHeaders = Array.from(container.querySelectorAll('tbody th .rbac-matrix-resource-name'))
      .map(el => el.textContent);
    expect(rowHeaders).toEqual([
      'Attendance',
      'Dashboard',
      'Department',
      'Employee',
      'Leave',
      'Payroll',
      'Profile',
      'Report',
      'Settings',
      'User',
    ]);

    // Two-row grouped header: resource bands on top (colSpan per group),
    // action-only labels below; the full key stays in title + sr-only text.
    const groupHeaders = Array.from(container.querySelectorAll('.rbac-matrix-group'))
      .map(el => el.textContent);
    expect(groupHeaders).toEqual([
      'Attendance',
      'Dashboard',
      'Department',
      'Employee',
      'Leave',
      'Payroll',
      'Profile',
      'Report',
      'Settings',
      'User',
    ]);

    const actionHeaderCells = Array.from(
      container.querySelectorAll('thead tr')[1].querySelectorAll('th')
    );
    expect(actionHeaderCells.map(el => el.getAttribute('title'))).toEqual(ALL_KEYS);
    expect(
      actionHeaderCells.map(el => el.querySelector('.rbac-action-label')?.textContent)
    ).toEqual(ALL_KEYS.map(key => key.split(':').slice(1).join(':')));

    // One permission checkbox per key for the default (admin) role —
    // Attendance keys included. (Select-all squares live in <th>, excluded.)
    expect(container.querySelectorAll('tbody td input[type="checkbox"]')).toHaveLength(ALL_KEYS.length);
    expect(screen.getByLabelText('Grant attendance:edit to admin')).not.toBeChecked();
    expect(screen.getByLabelText('Revoke employee:view from admin')).toBeChecked();
  });

  it('switches the displayed grants when another role is selected', () => {
    renderMatrix();

    expect(screen.getByLabelText('Revoke employee:view from admin')).toBeChecked();

    fireEvent.change(screen.getByLabelText('Select role'), { target: { value: '2' } });

    expect(screen.getByLabelText('Grant employee:view to employee')).not.toBeChecked();
    expect(screen.getByLabelText('Revoke attendance:view:own from employee')).toBeChecked();
    expect(screen.getByLabelText('Revoke employee:view:own from employee')).toBeChecked();
    expect(screen.queryByLabelText('Revoke employee:view from admin')).toBeNull();
  });

  it('marks unsaved changes, and Reset restores saved values without writing an audit entry', () => {
    renderMatrix();

    expect(screen.queryByText('Unsaved changes')).toBeNull();
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled();

    fireEvent.click(screen.getByLabelText('Grant attendance:edit to admin'));
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));

    expect(screen.getByLabelText('Grant attendance:edit to admin')).not.toBeChecked();
    expect(screen.queryByText('Unsaved changes')).toBeNull();
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled();
    expect(window.localStorage.getItem(PERMISSION_AUDIT_STORAGE_KEY)).toBeNull();
    expect(screen.getByText(/No saved permission changes yet/)).toBeInTheDocument();
  });

  it('saves the selected role replace-set and records one audit entry per changed permission', async () => {
    const { onSave } = renderMatrix();

    // Grant attendance:edit (was off) and revoke leave:apply (was on).
    fireEvent.click(screen.getByLabelText('Grant attendance:edit to admin'));
    fireEvent.click(screen.getByLabelText('Revoke leave:apply from admin'));
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    const [roleId, permissionIds] = onSave.mock.calls[0] as [number, number[]];
    expect(roleId).toBe(1);
    // Replace-set payload in column order: attendance:edit comes before
    // employee:view even though the fixture lists permissions reversed.
    const expectedIds = ['attendance:edit', 'employee:view', 'payroll:view'].map(
      key => permissions.find(p => p.key === key)!.id
    );
    expect(permissionIds).toEqual(expectedIds);

    // Audit entries are appended right after the save resolves.
    await waitFor(() => {
      const raw = window.localStorage.getItem(PERMISSION_AUDIT_STORAGE_KEY);
      expect(raw).not.toBeNull();
      expect(JSON.parse(raw!)).toHaveLength(2);
    });

    const stored = JSON.parse(window.localStorage.getItem(PERMISSION_AUDIT_STORAGE_KEY)!) as Array<Record<string, unknown>>;
    expect(stored).toHaveLength(2);
    expect(stored).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          role: 'admin',
          permissionKey: 'attendance:edit',
          previousValue: false,
          newValue: true,
        }),
        expect.objectContaining({
          role: 'admin',
          permissionKey: 'leave:apply',
          previousValue: true,
          newValue: false,
        }),
      ])
    );
    expect(typeof stored[0].timestamp).toBe('string');
    expect(Number.isNaN(Date.parse(stored[0].timestamp as string))).toBe(false);
  });

  it('keeps audit entries after a remount (localStorage persistence)', async () => {
    const first = renderMatrix();
    fireEvent.click(screen.getByLabelText('Grant dashboard:view to admin'));
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => {
      expect(first.onSave).toHaveBeenCalledTimes(1);
    });
    first.unmount();

    renderMatrix();
    // 'dashboard:view' appears twice after remount: column header + audit row.
    expect(await screen.findAllByText('dashboard:view')).toHaveLength(2);
  });

  it('writes no audit entry when the save fails, and keeps the edits', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('boom'));
    renderMatrix(onSave);

    fireEvent.click(screen.getByLabelText('Grant attendance:edit to admin'));
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });

    expect(window.localStorage.getItem(PERMISSION_AUDIT_STORAGE_KEY)).toBeNull();
    expect(screen.getByText(/No saved permission changes yet/)).toBeInTheDocument();
    // The unsaved edit is retained so the admin can retry.
    expect(screen.getByLabelText('Revoke attendance:edit from admin')).toBeChecked();
  });

  it('filters columns and resource rows by the search query', () => {
    const { container } = renderMatrix();

    fireEvent.change(screen.getByLabelText('Search permissions'), {
      target: { value: 'attendance' },
    });

    // Only the three attendance permissions remain, in the Attendance row.
    expect(container.querySelectorAll('tbody td input[type="checkbox"]')).toHaveLength(3);
    expect(screen.getByLabelText('Grant attendance:edit to admin')).not.toBeChecked();
    expect(screen.getByLabelText('Grant attendance:view:own to admin')).not.toBeChecked();
    expect(screen.queryByLabelText('Grant employee:view to admin')).toBeNull();

    const rowNames = Array.from(container.querySelectorAll('tbody th .rbac-matrix-resource-name'))
      .map(el => el.textContent);
    expect(rowNames).toEqual(['Attendance']);
    expect(
      Array.from(container.querySelectorAll('.rbac-matrix-group')).map(el => el.textContent)
    ).toEqual(['Attendance']);

    // Clearing the search restores the full matrix.
    fireEvent.change(screen.getByLabelText('Search permissions'), { target: { value: '' } });
    expect(container.querySelectorAll('tbody td input[type="checkbox"]')).toHaveLength(ALL_KEYS.length);
  });

  it('selects and clears all permissions of one resource in one click', () => {
    renderMatrix();

    // Fixture: admin starts with none of the Attendance permissions granted.
    fireEvent.click(screen.getByLabelText('Select all Attendance permissions'));
    // The square select-all checkbox itself flips to checked (label becomes Clear all).
    expect(screen.getByLabelText('Clear all Attendance permissions')).toBeChecked();
    expect(screen.getByLabelText('Revoke attendance:edit from admin')).toBeChecked();
    expect(screen.getByLabelText('Revoke attendance:view from admin')).toBeChecked();
    expect(screen.getByLabelText('Revoke attendance:view:own from admin')).toBeChecked();
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Clear all Attendance permissions'));
    expect(screen.getByLabelText('Select all Attendance permissions')).not.toBeChecked();
    expect(screen.getByLabelText('Grant attendance:edit to admin')).not.toBeChecked();
    expect(screen.getByLabelText('Grant attendance:view to admin')).not.toBeChecked();
    expect(screen.getByLabelText('Grant attendance:view:own to admin')).not.toBeChecked();
    // Back to the saved state: no unsaved indicator remains.
    expect(screen.queryByText('Unsaved changes')).toBeNull();
  });

  it('select-all applies only to visible permissions, and hidden grants still save', async () => {
    const { onSave, container } = renderMatrix();

    // "view:own" matches attendance/employee/leave/payroll own-scoped columns.
    fireEvent.change(screen.getByLabelText('Search permissions'), {
      target: { value: 'view:own' },
    });
    expect(container.querySelectorAll('tbody td input[type="checkbox"]')).toHaveLength(4);

    fireEvent.click(screen.getByLabelText('Select all Attendance permissions'));
    expect(screen.getByLabelText('Revoke attendance:view:own from admin')).toBeChecked();

    // Hidden attendance:edit was NOT toggled by the filtered select-all.
    fireEvent.change(screen.getByLabelText('Search permissions'), { target: { value: '' } });
    expect(screen.getByLabelText('Grant attendance:edit to admin')).not.toBeChecked();

    // Save still sends the full replace-set, including hidden checked grants
    // (employee:view + leave:apply from the fixture) plus the new one.
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    const expectedIds = ['attendance:view:own', 'employee:view', 'leave:apply', 'payroll:view'].map(
      key => permissions.find(p => p.key === key)!.id
    );
    expect(onSave).toHaveBeenCalledWith(1, expectedIds);
  });
});
