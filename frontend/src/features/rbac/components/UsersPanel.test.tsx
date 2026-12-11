import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { UsersPanel } from './UsersPanel';

// Permissions are enforced by the API; stub Can to render its children so the
// Add User / Assign Roles buttons are visible in tests.
vi.mock('@features/auth/components/Can', () => ({
  Can: ({ children }: { children: React.ReactNode }) => <>{children}</>
}));

const roles = [
  { id: 1, name: 'admin' },
  { id: 2, name: 'employee' },
];

const employees = [
  { id: 1, name: 'Asha Rao', email: 'asha@example.com' },
  { id: 9, name: 'YASH', email: 'yash@gmail.com' },
];

function renderPanel(onCreateUser = vi.fn().mockResolvedValue(undefined)) {
  render(
    <UsersPanel
      users={[]}
      roles={roles}
      employees={employees}
      isLoading={false}
      isFetching={false}
      onSetRoles={vi.fn().mockResolvedValue(undefined)}
      onCreateUser={onCreateUser}
    />
  );
  return { onCreateUser };
}

describe('UsersPanel', () => {
  it('is headed just "Users" with an Add User button', () => {
    renderPanel();
    expect(screen.getByRole('heading', { name: 'Users' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '+ Add User' })).toBeInTheDocument();
  });

  it('creates a login user with email + password, linked employee, and initial roles', async () => {
    const { onCreateUser } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: '+ Add User' }));

    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'YASH' } });
    fireEvent.change(screen.getByLabelText(/Login email/i), { target: { value: 'yash@gmail.com' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'secret123' } });
    fireEvent.change(screen.getByLabelText(/Linked employee/i), { target: { value: '9' } });
    fireEvent.click(screen.getByLabelText('employee'));

    // Create stays disabled until the password is long enough (3 chars here
    // would fail); with secret123 it is enabled.
    const createButton = screen.getByRole('button', { name: 'Create User' });
    expect(createButton).toBeEnabled();
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(onCreateUser).toHaveBeenCalledWith({
        name: 'YASH',
        email: 'yash@gmail.com',
        password: 'secret123',
        employeeId: 9,
        roleIds: [2],
      });
    });
  });

  it('keeps Create User disabled until name, email, and a 6+ char password are entered', () => {
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: '+ Add User' }));

    expect(screen.getByRole('button', { name: 'Create User' })).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'YASH' } });
    fireEvent.change(screen.getByLabelText(/Login email/i), { target: { value: 'yash@gmail.com' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: '123' } });
    expect(screen.getByRole('button', { name: 'Create User' })).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: '123456' } });
    expect(screen.getByRole('button', { name: 'Create User' })).toBeEnabled();
  });
});
