import { useContext } from 'react';
import { AuthContext } from '@features/auth/hooks/useAuth';
import { Navigate, useLocation } from 'react-router-dom';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';

// CONCEPT: Protected Route Wrapper
// What it does: Redirects unauthenticated users to login page.
// Why we use it: Centralizes auth check instead of repeating in every page component.
// Alternative: Could use React Router's loader pattern, but this is simpler for learning.
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const context = useContext(AuthContext);
  // Hooks must run unconditionally: read the location BEFORE any early return.
  const location = useLocation();

  if (!context) {
    return <Navigate to="/login" replace />;
  }
  const { user, loading } = context;

  // Show loading spinner while auth state initializes (refreshUser runs on mount)
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // CONCEPT: React Router Navigate with state
  // What it does: Redirects to /login and preserves original destination in state.
  // Why we use it: After login, user returns to the page they originally wanted.
  // replace: true prevents the login page from being in browser history.
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}