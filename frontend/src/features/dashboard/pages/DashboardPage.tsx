import type { ReactNode } from 'react';
import { useDashboardStats, type DashboardStats } from '../hooks/useDashboard';
import { Card } from '@shared/components/Card';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import { Button } from '@shared/components/Button';
import { getApiErrorMessage } from '@shared/utils/apiError';

// CONCEPT: Dashboard Page
// What it does: Renders org-wide stats (employees, leave, attendance, departments)
// and a recent-employees list, all fetched from /api/dashboard/stats.
//
// States:
//   - loading: skeleton/spinner while the first fetch is in flight
//   - error: retry button if the request fails (401 is handled transparently
//     by the api client's refresh-token interceptor)
//   - empty: recent list shows "No recent employees" when there are none
//
// Authorization: `dashboard:view` is held by all three roles, so the page is
// visible to everyone. The backend enforces it; the UI just renders what it
// receives. Stats are org-wide (not scoped), matching the backend which uses
// requirePermission (not requireScopedPermission).

interface StatCardProps {
  icon: ReactNode;
  value: number | string;
  label: string;
}

function StatSvg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

const UsersStatIcon = () => (
  <StatSvg>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5" />
    <path d="M16 5.5a3.5 3.5 0 0 1 0 6.5" />
    <path d="M17.5 15.3c2 .5 3.5 2 3.5 4.7" />
  </StatSvg>
);

const ActiveStatIcon = () => (
  <StatSvg>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 12.5l2.5 2.5 4.5-5" />
  </StatSvg>
);

const LeaveStatIcon = () => (
  <StatSvg>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z" />
    <path d="M14 3v5h5" />
    <path d="M9 13h6M9 17h6" />
  </StatSvg>
);

const BuildingStatIcon = () => (
  <StatSvg>
    <path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16" />
    <path d="M15 9h4a2 2 0 0 1 2 2v10" />
    <path d="M3 21h18" />
    <path d="M9 7h2M9 11h2M9 15h2" />
  </StatSvg>
);

const ClockStatIcon = () => (
  <StatSvg>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </StatSvg>
);

function StatCard({ icon, value, label }: StatCardProps) {
  return (
    <Card className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div className="stat-content">
        <span className="stat-value">{value}</span>
        <span className="stat-label">{label}</span>
      </div>
    </Card>
  );
}

export function DashboardPage() {
  const { data, isLoading, isFetching, error, refetch } = useDashboardStats();
  const stats: DashboardStats | undefined = data?.data;

  if (isLoading) {
    return (
      <div className="page">
        <header className="page-header">
          <h1>Dashboard</h1>
          <p className="page-subtitle">Overview of your organization</p>
        </header>
        <div className="loading-placeholder">
          <LoadingSpinner size="lg" />
          <p>Loading dashboard…</p>
        </div>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="page">
        <header className="page-header">
          <h1>Dashboard</h1>
          <p className="page-subtitle">Overview of your organization</p>
        </header>
        <Card className="error-card">
          <p>Unable to load dashboard.</p>
          <p className="rbac-perm-desc">{getApiErrorMessage(error, 'Unknown error')}</p>
          <Button onClick={() => refetch()}>Retry</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>Dashboard</h1>
        <p className="page-subtitle">Real-time overview of your organization.</p>
      </header>

      <div className="stats-grid">
        <StatCard icon={<UsersStatIcon />} value={stats?.totalEmployees ?? 0} label="Total Employees" />
        <StatCard icon={<ActiveStatIcon />} value={stats?.activeEmployees ?? 0} label="Active" />
        <StatCard icon={<LeaveStatIcon />} value={stats?.onLeave ?? 0} label="On Leave" />
        <StatCard icon={<BuildingStatIcon />} value={stats?.departments ?? 0} label="Departments" />
        <StatCard icon={<ClockStatIcon />} value={stats?.presentToday ?? 0} label="Present Today" />
      </div>

      <Card className="recent-section">
        <div className="recent-header">
          <h2>Recent Employees</h2>
          {isFetching && (
            <button className="refresh-btn" onClick={() => void refetch()} aria-label="Refresh">
              <LoadingSpinner size="sm" />
            </button>
          )}
        </div>

        {stats?.recent?.length ? (
          <div className="recent-list">
            {stats.recent.map(emp => (
              <div key={emp.id} className="recent-item">
                <span className="recent-name">{emp.name}</span>
                <span className="recent-dept">{emp.department ?? '—'}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="loading-placeholder">
            <p>No recent employees.</p>
          </div>
        )}
      </Card>

      {isFetching && !isLoading && (
        <div className="background-fetch-indicator" aria-live="polite">
          <LoadingSpinner size="sm" />
          <span>Updating…</span>
        </div>
      )}
    </div>
  );
}
