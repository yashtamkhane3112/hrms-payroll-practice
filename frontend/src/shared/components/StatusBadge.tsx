import { cn } from '@shared/utils/cn';

// CONCEPT: StatusBadge Component
// What it does: Displays a colored badge based on status value.
// Why we use it: Consistent status visualization across the app.
// Problem it solves: Avoids duplicating status color logic in every component.
// Where else useful: Any categorical data display - priority, state, type, role.

type Status = 'active' | 'inactive' | 'pending' | 'approved' | 'rejected' | 'present' | 'absent' | 'late' | 'half-day';

interface StatusBadgeProps {
  status: Status;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span className={cn('badge', 'status-badge', `status-${status}`, className)}>
      {status}
    </span>
  );
}
