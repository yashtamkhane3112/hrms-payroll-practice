import { useAuth } from '@features/auth/hooks/useAuth';
import { ThemeToggle } from '../ThemeToggle';

export function Header() {
  const { user } = useAuth();

  return (
    <header className="header" role="banner">
      <div className="header-left">
        <h1 className="logo">
          <img src="/logo.svg" alt="" className="brand-logo-img" />
          HRMS
        </h1>
      </div>
      <div className="header-right">
        <div className="user-menu">
          <ThemeToggle />
          <span className="user-avatar" aria-hidden="true">
            {user?.name?.charAt(0)}
          </span>
          <span className="user-name">{user?.name}</span>
          <span className="user-role-badge">{user?.role}</span>
        </div>
      </div>
    </header>
  );
}