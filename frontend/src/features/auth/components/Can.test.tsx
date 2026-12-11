import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Can } from './Can';

// Stub the auth context with an employee-role user holding only :own-scoped
// view grants — the Yash case: he must be able to reach Leaves/Attendance
// (the API scopes the rows), but not approve leaves or delete employees.
vi.mock('@features/auth/hooks/useAuth', async () => {
  const React = await import('react');
  return {
    AuthContext: React.createContext({
      user: {
        id: 4,
        name: 'YASH',
        email: 'yash@gmail.com',
        role: 'employee',
        permissions: ['leave:view:own', 'attendance:view:own', 'leave:apply'],
      },
      loading: false,
      login: async () => {
        throw new Error('not used in Can tests');
      },
      logout: async () => {},
      refreshUser: async () => {},
    }),
  };
});

describe('Can with :own-scoped grants', () => {
  it('shows view-gated UI (nav links, pages) for leave:view:own holders', () => {
    render(
      <Can permission="leave:view" fallback={<span>no leaves</span>}>
        <span>Leaves link</span>
      </Can>
    );
    expect(screen.getByText('Leaves link')).toBeInTheDocument();
  });

  it('shows attendance UI for attendance:view:own holders', () => {
    render(
      <Can permission="attendance:view" fallback={<span>no attendance</span>}>
        <span>Attendance link</span>
      </Can>
    );
    expect(screen.getByText('Attendance link')).toBeInTheDocument();
  });

  it('still hides non-view actions the user was never granted', () => {
    render(
      <>
        <Can permission="leave:approve" fallback={<span>cannot approve</span>}>
          <span>Approve button</span>
        </Can>
        <Can permission="employee:delete" fallback={<span>cannot delete</span>}>
          <span>Delete button</span>
        </Can>
      </>
    );
    expect(screen.queryByText('Approve button')).toBeNull();
    expect(screen.getByText('cannot approve')).toBeInTheDocument();
    expect(screen.queryByText('Delete button')).toBeNull();
    expect(screen.getByText('cannot delete')).toBeInTheDocument();
  });
});
