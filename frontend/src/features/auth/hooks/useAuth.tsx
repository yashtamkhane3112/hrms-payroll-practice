import { useState, useEffect, useCallback, ReactNode, createContext, useContext } from 'react';
/* eslint-disable react-refresh/only-export-components -- context module intentionally exports the provider, the context, and the consumer hook together */
import { api, setAccessToken } from '@services/api';
import { User, AuthResponse, ApiResponse } from '@shared/types/common';
import toast from 'react-hot-toast';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

// CONCEPT: React Context for Global Auth State
// What it does: Provides auth state (user, loading) and actions (login, logout) to any component.
// Why we use it: Avoids prop drilling auth through multiple component layers.
// Alternative: Could use Zustand, but Context is built-in and sufficient for auth.
const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  // Read the current route so the mount bootstrap only runs on protected
  // routes. On /login the bootstrap would call /auth/me without a token,
  // get a 401, and trigger the refresh/redirect loop.
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';

  // CONCEPT: useCallback for stable function reference
  // What it does: Memoizes the function so it doesn't recreate on every render.
  // Why we use it: Prevents unnecessary re-renders of components that depend on this function.
  // Dependencies: [] means it never changes (stable reference).
  const refreshUser = useCallback(async () => {
    try {
      // CONCEPT: Axios GET with TypeScript generics
      // What it does: Calls /auth/me endpoint, expects the envelope data shape.
      // Why we use it: Type-safe API calls with autocomplete.
      // The mock API returns { success: true, data: { user } } in the body,
      // so we read user from response.data.data.
      const response = await api.get<ApiResponse<AuthResponse>>('/auth/me');
      setUser(response.data.data.user);
    } catch {
      // Token invalid/expired - user not authenticated
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // CONCEPT: useEffect for side effects on mount
  // What it does: Runs refreshUser once when AuthProvider mounts.
  // Why we use it: Restores session on page refresh by checking if access token is valid.
  // Empty dependency array [] = run only on mount (like componentDidMount).
  useEffect(() => {
    // Bootstrap the session once on mount. refreshUser performs network I/O and
    // only sets state after awaiting /auth/me, so this does not cause a loop.
    // Only bootstrap on protected routes (/app/*, /lab/*). On public paths
    // there is no token yet, so refreshUser would fire a doomed /auth/me
    // request and trigger the 401 refresh redirect loop.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!pathname.startsWith('/app') && !pathname.startsWith('/lab')) {
      // No session bootstrap on public paths; finish loading so protected
      // routes (where the user logs in) are not stuck on the spinner.
      setLoading(false);
      return;
    }
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials: { email: string; password: string }) => {
    const response = await api.post<ApiResponse<AuthResponse>>('/auth/login', credentials);
    const { user: loggedInUser, accessToken } = response.data.data;
    setAccessToken(accessToken);
    setUser(loggedInUser);
    // CONCEPT: Toast notifications
    // What it does: Shows temporary success message to user.
    // Why we use it: Better UX than inline messages - doesn't clutter UI.
    toast.success(`Welcome back, ${loggedInUser.name}!`);
    return loggedInUser;
  };

  const logout = async () => {
    try {
      // CONCEPT: API logout endpoint
      // What it does: Invalidates refresh token on server (clears HttpOnly cookie).
      // Why we use it: Security - prevents token reuse after logout.
      await api.post('/auth/logout');
      toast.success('Logged out successfully');
    } catch {
      // Even if API fails, clear local state
      toast.error('Logout failed, but session cleared locally');
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  const value: AuthContextType = { user, loading, login, logout, refreshUser };

  // CONTEXT: React Context Provider
  // What it does: Provides context value to all descendants.
  // Why: <AuthContext.Provider value={...}> is the classic Provider element.
  // React 19 still supports this form; using it as a JSX element here.
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// CONCEPT: Custom hook for consuming context
// What it does: Provides type-safe access to auth context with error if used outside provider.
// Why we use it: Encapsulates useContext call, throws helpful error if misused.
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export { AuthContext };