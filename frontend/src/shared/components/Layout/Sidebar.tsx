import { NavLink } from 'react-router-dom';
import { useAuth } from '@features/auth/hooks/useAuth';
import { Button } from '../Button';
import { Can } from '@features/auth/components/Can';

import type { ReactNode } from 'react';

interface NavItem {
  path: string;
  label: string;
  icon: ReactNode;
  permission?: string;
}

function NavSvg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

const DashboardIcon = () => (
  <NavSvg>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </NavSvg>
);

const UsersIcon = () => (
  <NavSvg>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5" />
    <path d="M16 5.5a3.5 3.5 0 0 1 0 6.5" />
    <path d="M17.5 15.3c2 .5 3.5 2 3.5 4.7" />
  </NavSvg>
);

const BuildingIcon = () => (
  <NavSvg>
    <path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16" />
    <path d="M15 9h4a2 2 0 0 1 2 2v10" />
    <path d="M3 21h18" />
    <path d="M9 7h2M9 11h2M9 15h2" />
  </NavSvg>
);

const CalendarIcon = () => (
  <NavSvg>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M8 3v4M16 3v4M3 10h18" />
  </NavSvg>
);

const LeavesIcon = () => (
  <NavSvg>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z" />
    <path d="M14 3v5h5" />
    <path d="M9 13h6M9 17h6" />
  </NavSvg>
);

const PayrollIcon = () => (
  <NavSvg>
    <rect x="3" y="6" width="18" height="13" rx="2" />
    <path d="M3 10h18" />
    <path d="M7 15h4" />
  </NavSvg>
);

const ShieldIcon = () => (
  <NavSvg>
    <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
    <path d="M9 12l2 2 4-4" />
  </NavSvg>
);

// CONCEPT: Navigation configuration with permissions
// What it does: Declares all nav items with their required permissions.
// Why we use it: Single source of truth for navigation; easy to add/remove items.
const NAV_ITEMS: NavItem[] = [
  { path: '/app/dashboard', label: 'Dashboard', icon: <DashboardIcon />, permission: 'dashboard:view' },
  { path: '/app/employees', label: 'Employees', icon: <UsersIcon />, permission: 'employee:view' },
  { path: '/app/departments', label: 'Departments', icon: <BuildingIcon />, permission: 'department:view' },
  { path: '/app/attendance', label: 'Attendance', icon: <CalendarIcon />, permission: 'attendance:view' },
  { path: '/app/leaves', label: 'Leaves', icon: <LeavesIcon />, permission: 'leave:view' },
  { path: '/app/payroll', label: 'Payroll', icon: <PayrollIcon />, permission: 'payroll:view' },
  { path: '/app/rbac', label: 'Access Control', icon: <ShieldIcon />, permission: 'user:manage' }
];

export function Sidebar() {
  const { user, logout } = useAuth();

  return (
    <aside className="sidebar" role="navigation" aria-label="Main navigation">
      <nav>
        <ul className="nav-list">
          {NAV_ITEMS.map(item => (
            <li key={item.path}>
              {/* CONCEPT: Conditional rendering with Can component
              // What it does: Only renders NavLink if user has permission.
              // Why we use it: Role-aware navigation - Employee won't see Employees/Departments. */}
              {item.permission ? (
                <Can permission={item.permission}>
                  <NavLink
                    to={item.path}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    <span className="nav-icon">{item.icon}</span>
                    <span>{item.label}</span>
                  </NavLink>
                </Can>
              ) : (
                <NavLink
                  to={item.path}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              )}
            </li>
          ))}
        </ul>
      </nav>
      <div className="sidebar-footer">
        <div className="user-info">
          <span className="user-name">{user?.name}</span>
          <span className="user-role">{user?.role}</span>
        </div>
        <Button variant="ghost" size="sm" onClick={logout} className="w-full">
          Logout
        </Button>
      </div>
    </aside>
  );
}