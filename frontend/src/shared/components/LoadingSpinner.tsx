import { cn } from '@shared/utils/cn';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

// Small inline loaders (inside buttons) stay a classic ring spinner.
// Page-level loaders (md/lg) get the cat: bobbing body, blinking eyes and a
// wagging tail (CSS in global.css, disabled under prefers-reduced-motion).
export function LoadingSpinner({ size = 'md', className }: LoadingSpinnerProps) {
  if (size === 'sm') {
    return (
      <svg
        className={cn('spinner', 'spinner-sm', className)}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        role="status"
        aria-label="Loading"
      >
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" opacity="0.25" />
        <path
          fill="currentColor"
          opacity="0.75"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
    );
  }

  return (
    <span className={cn('loading-cat-wrap', `loading-cat-${size}`, className)} role="status" aria-label="Loading">
      <svg className="loading-cat" viewBox="0 0 64 48" aria-hidden="true">
        <path
          className="loading-cat-tail"
          d="M43 39C52 38 56 31 54 23"
          fill="none"
          stroke="#4f46e5"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <ellipse cx="27" cy="36" rx="17" ry="10" fill="#4f46e5" />
        <path d="M15 19L13 6l12 6z" fill="#4f46e5" />
        <path d="M39 19l2-13-12 6z" fill="#4f46e5" />
        <path d="M17.5 16L16.5 9.5l6.5 3.5z" fill="#f9a8d4" />
        <path d="M36.5 16l1-6.5L31 13z" fill="#f9a8d4" />
        <circle cx="27" cy="23" r="14" fill="#4f46e5" />
        <ellipse className="loading-cat-eyes" cx="22" cy="22" rx="2" ry="2.8" fill="#ffffff" />
        <ellipse className="loading-cat-eyes" cx="32" cy="22" rx="2" ry="2.8" fill="#ffffff" />
        <path d="M24.5 26.5h5l-2.5 3.5z" fill="#f9a8d4" />
        <g stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.85">
          <path d="M20 27l-9-3" />
          <path d="M20 30l-9 1" />
          <path d="M34 27l9-3" />
          <path d="M34 30l9 1" />
        </g>
        <ellipse cx="17" cy="45" rx="7" ry="2.6" fill="#3730a3" />
        <ellipse cx="37" cy="45" rx="7" ry="2.6" fill="#3730a3" />
      </svg>
      <span className="loading-dots" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
    </span>
  );
}
