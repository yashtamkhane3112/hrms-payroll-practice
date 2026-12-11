import { createBrowserRouter, Outlet } from 'react-router-dom';
/* eslint-disable react-refresh/only-export-components -- router module intentionally builds lazy route components and exports the router instance */
import { lazy, Suspense } from 'react';
import { Layout } from '@shared/components/Layout/Layout';
import { ProtectedRoute } from '@features/auth/components/ProtectedRoute';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';

// CONCEPT: React.lazy() for Code Splitting
// What it does: Loads component only when route is visited (dynamic import).
// Why we use it: Reduces initial bundle size - users only download code for pages they visit.
// Syntax: lazy(() => import('./Component').then(m => ({ default: m.ComponentName })))
// The .then() wrapper is needed because dynamic import returns a module namespace object.

const LoginPage = lazy(() => import('../features/auth/pages/LoginPage').then(m => ({ default: m.LoginPage })));
const DashboardPage = lazy(() => import('../features/dashboard/pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const EmployeesPage = lazy(() => import('../features/employees/pages/EmployeesPage').then(m => ({ default: m.EmployeesPage })));
const DepartmentsPage = lazy(() => import('../features/departments/pages/DepartmentsPage').then(m => ({ default: m.DepartmentsPage })));
const AttendancePage = lazy(() => import('../features/attendance/pages/AttendancePage').then(m => ({ default: m.AttendancePage })));
const LeavesPage = lazy(() => import('../features/leaves/pages/LeavesPage').then(m => ({ default: m.LeavesPage })));
const RbacPage = lazy(() => import('../features/rbac/pages/RbacPage').then(m => ({ default: m.RbacPage })));
const PayrollPage = lazy(() => import('../features/payroll/pages/PayrollPage').then(m => ({ default: m.PayrollPage })));
const LandingPage = lazy(() => import('../features/landing/pages/LandingPage').then(m => ({ default: m.LandingPage })));
// PracticeLab is a .jsx file; the ambient declaration in src/types/jsx.d.ts
// supplies its module type.
const PracticeLabPage = lazy(() => import('../practice-lab/PracticeLab.jsx'));

// CONCEPT: Suspense Fallback Component
// What it does: Shows loading UI while lazy component loads.
// Why we use it: Required by React when using lazy() - Suspense boundary catches the promise.
function LoadingFallback() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
      <LoadingSpinner size="lg" />
    </div>
  );
}

// Wrapper to avoid repeating Suspense in every layout
function SuspenseWrapper({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<LoadingFallback />}>{children}</Suspense>;
}

// Public layout (no sidebar/header) - used for login page
function PublicLayout({ children }: { children: React.ReactNode }) {
  return <div className="public-layout">{children}</div>;
}

// Private layout with full app shell (header, sidebar, footer)
// Layout already renders <Outlet /> inside <main>, so no children are passed here.
// Suspense boundary for lazy-loaded route components lives inside Layout.
function PrivateLayout() {
  return <Layout />;
}

// Practice lab layout (separate from main app)
function PracticeLayout() {
  return (
    <div className="lab-layout">
      <SuspenseWrapper>
        <Outlet />
      </SuspenseWrapper>
    </div>
  );
}

// CONCEPT: React Router v7 createBrowserRouter
// What it does: Defines all routes declaratively as a configuration object.
// Why we use it: 
//   - Type-safe route definitions
//   - Supports nested routes, loaders, actions, error boundaries
//   - Better for code splitting than <Routes> component approach

export const router = createBrowserRouter([
  // Redirect root to dashboard
  {
    path: '/',
    element: <LandingPage />,
  },
  // Public route (no auth required)
  {
    path: '/login',
    element: <PublicLayout><LoginPage /></PublicLayout>,
  },
  // Protected routes - all children require authentication
  {
    // CONCEPT: Wrapper element with ProtectedRoute
    // What it does: Wraps all children in ProtectedRoute component.
    // Why we use it: Single auth check for multiple routes instead of repeating.
    element: <ProtectedRoute><PrivateLayout /></ProtectedRoute>,
    children: [
      { path: 'app/dashboard', element: <DashboardPage /> },
      { path: 'app/employees', element: <EmployeesPage /> },
      { path: 'app/departments', element: <DepartmentsPage /> },
      { path: 'app/attendance', element: <AttendancePage /> },
      { path: 'app/leaves', element: <LeavesPage /> },
      { path: 'app/payroll', element: <PayrollPage /> },
      { path: 'app/rbac', element: <RbacPage /> },
    ],
  },
  // Practice lab routes (also protected)
  {
    element: <ProtectedRoute><PracticeLayout /></ProtectedRoute>,
    children: [
      { path: 'lab/*', element: <PracticeLabPage /> },
    ],
  },
  // 404 catch-all (must be last)
  {
    path: '*',
    element: <div style={{ padding: '40px', textAlign: 'center' }}>
      <h1>404 - Page Not Found</h1>
      <p>The page you're looking for doesn't exist.</p>
    </div>,
  },
]);