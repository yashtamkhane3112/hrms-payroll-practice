import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useLocation } from 'react-router-dom';
import { getApiErrorMessage } from '@shared/utils/apiError';
import { useAuth } from '../hooks/useAuth';
import { Button } from '@shared/components/Button';
import { Input } from '@shared/components/Input';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import toast from 'react-hot-toast';

// CONCEPT: Zod Schema Validation
// What it does: Defines validation rules declaratively.
// Why we use it: Single source of truth for validation (client + server).
// TypeScript infers the form type automatically via z.infer<>.
const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

// Type inferred from Zod schema - no manual type maintenance needed.
type LoginFormData = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // CONCEPT: React Router useLocation state
  // What it does: Reads the `state` passed during navigation (from ProtectedRoute).
  // Why we use it: Redirects user back to the page they originally wanted after login.
  // Alternative: Could use a query param like ?redirect=/app/employees
  const intended = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? null;

  // Default landing when there is no intended destination: the first section
  // the user's permissions actually allow. Employee-role users hold no
  // dashboard:view (their grants are :own-scoped) — sending them to
  // /app/dashboard lands on a permission error, so land them on Leaves
  // (leave:apply / leave:view:own) instead, then Attendance, then Employees.
  const landingPathFor = (permissions: string[]) => {
    const has = (permission: string) =>
      permissions.includes(permission) ||
      permissions.includes(`${permission}:own`) ||
      permissions.includes('*') ||
      permissions.includes(`${permission.split(':')[0]}:*`);
    if (has('dashboard:view')) return '/app/dashboard';
    if (has('leave:view') || permissions.includes('leave:apply')) return '/app/leaves';
    if (has('attendance:view')) return '/app/attendance';
    if (has('employee:view')) return '/app/employees';
    if (has('department:view')) return '/app/departments';
    return '/app/dashboard';
  };

  // CONCEPT: React Hook Form (RHF) with Zod resolver
  // What it does: Manages form state, validation, and submission.
  // Why we use it: 
  //   - performant (minimal re-renders via uncontrolled inputs)
  //   - built-in validation with Zod schema
  //   - easy error handling and field registration
  // mode: 'onBlur' validates when user leaves a field (better UX than onChange)
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur'
  });

  async function onSubmit(data: LoginFormData) {
    setLoading(true);
    setError('');
    try {
      const loggedInUser = await login(data);
      reset(); // Clear form after successful login
      navigate(intended ?? landingPathFor(loggedInUser.permissions), { replace: true }); // replace: true prevents back-button to login
    } catch (err: unknown) {
      // CONCEPT: Error handling with Axios response
      // What it does: Extracts error message from server response.
      // Why we use it: Shows user-friendly error instead of generic "Login failed".
      // The mock API returns { error: { message: "..." } } in err.response.data
      const message = getApiErrorMessage(err, 'Login failed. Please try again.');
      setError(message);
      toast.error(message); // Also show as toast notification
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <h1>HRMS</h1>
          <p className="login-subtitle">Sign in to access your dashboard</p>
        </div>

        {/* Local error state for inline display (form-level errors) */}
        {error && <div className="login-error" role="alert">{error}</div>}

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            {/* CONCEPT: RHF register() spread
            // What it does: Connects input to RHF (name, onChange, onBlur, ref).
            // Why we use it: No manual onChange handlers needed.
            // The Input component handles error display via error prop. */}
            <Input
              id="email"
              type="email"
              placeholder="admin@hrms.local"
              {...register('email')}
              error={errors.email?.message}
              autoComplete="email"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              {...register('password')}
              error={errors.password?.message}
              autoComplete="current-password"
              disabled={loading}
            />
          </div>

          {/* Loading spinner inside button during submission */}
          <Button type="submit" className="login-btn" loading={loading} disabled={loading}>
            {loading ? <> <LoadingSpinner size="sm" /> Signing in... </> : 'Sign In'}
          </Button>
        </form>

        <div className="login-hints">
          <h3>Demo Accounts</h3>
          <ul>
            <li><strong>Admin:</strong> admin@hrms.local / admin123</li>
            <li><strong>Manager:</strong> manager@hrms.local / manager123</li>
            <li><strong>Employee:</strong> employee@hrms.local / employee123</li>
          </ul>
        </div>
      </div>
    </div>
  );
}