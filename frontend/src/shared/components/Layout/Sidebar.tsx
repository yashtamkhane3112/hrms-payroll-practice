import { NavLink } from 'react-router-dom';
import { useAuth } from '@features/auth/hooks/useAuth';
import { Button } from '../Button';
import { Can } from '@features/auth/components/Can';

interface NavItem {
  path: string;
  label: string;
  icon: string;
  permission?: string;
}

// CONCEPT: Navigation configuration with permissions
// What it does: Declares all nav items with their required permissions.
// Why we use it: Single source of truth for navigation; easy to add/remove items.
const NAV_ITEMS: NavItem[] = [
  { path: '/app/dashboard', label: 'Dashboard', icon: '📊', permission: 'dashboard:view' },
  { path: '/app/employees', label: 'Employees', icon: '👥', permission: 'employee:view' },
  { path: '/app/departments', label: 'Departments', icon: '🏢', permission: 'department:view' },
  { path: '/app/attendance', label: 'Attendance', icon: '📅', permission: 'attendance:view' },
  { path: '/app/leaves', label: 'Leaves', icon: '📝', permission: 'leave:view' },
  { path: '/app/payroll', label: 'Payroll', icon: '💰', permission: 'payroll:view' },
  { path: '/app/rbac', label: 'Access Control', icon: '🔐', permission: 'user:manage' }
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