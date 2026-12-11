import { cn } from '@shared/utils/cn';
import { LoadingSpinner } from './LoadingSpinner';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

// CONCEPT: Variant-driven component API
// What it does: One Button with `variant`/`size` props instead of many ad-hoc
// button classes across pages.
// Why we use it: semantic class names (`btn btn-primary btn-sm`) live in
// global.css next to the design tokens — no utility-CSS build step required.
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn('btn', `btn-${variant}`, `btn-${size}`, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <LoadingSpinner size="sm" className="btn-spinner" />}
      {children}
    </button>
  );
}
