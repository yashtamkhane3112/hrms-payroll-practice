import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { LeaveForm } from './LeaveForm';

// Own-scoped users (employee:view:own) get back exactly one employee from
// the scoped list — themselves. Stub the employees hook with that shape.
vi.mock('@features/employees/hooks/useEmployees', () => ({
  useEmployees: () => ({
    data: {
      data: [
        {
          id: 9,
          name: 'YASH',
          email: 'yash@gmail.com',
          phone: '71236547890',
          departmentId: 1,
          designation: 'dev',
          joiningDate: '2026-12-02',
          status: 'active',
          skills: ['react', 'ts'],
        },
      ],
    },
    isLoading: false,
  }),
}));

describe('LeaveForm for an own-scoped employee', () => {
  it('pre-selects the only employee in the scoped list', async () => {
    render(<LeaveForm onSubmit={vi.fn()} onCancel={vi.fn()} />);

    const select = screen.getByLabelText(/Employee/i) as HTMLSelectElement;
    await waitFor(() => {
      expect(select.value).toBe('9');
    });
    expect(screen.getByRole('option', { name: 'YASH' })).toBeInTheDocument();
  });
});
