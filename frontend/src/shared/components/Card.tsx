import { cn } from '@shared/utils/cn';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'outlined';
}

export function Card({ children, variant = 'default', className, ...props }: CardProps) {
  return (
    <div className={cn('card', `card-${variant}`, className)} {...props}>
      {children}
    </div>
  );
}
