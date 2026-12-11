import { Modal } from './Modal';
import { Button } from './Button';

// CONCEPT: ConfirmationDialog Component
// What it does: Pre-built modal for dangerous actions (delete, etc.).
// Why we use it: Consistent confirmation UX; composes Modal + Button.
// Problem it solves: Avoids duplicating confirmation logic across features.
// Where else useful: Any irreversible action - delete, archive, revoke access.

interface ConfirmationDialogProps {
  open: boolean;
  title?: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
  confirmVariant?: 'danger' | 'primary';
}

export function ConfirmationDialog({
  open,
  title = 'Are you sure?',
  message,
  onConfirm,
  onCancel,
  confirmLabel = 'Confirm',
  confirmVariant = 'danger',
}: ConfirmationDialogProps) {
  return (
    <Modal open={open} title={title} onClose={onCancel} size="sm">
      <p className="confirm-message">{message}</p>
      <div className="confirm-actions">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant={confirmVariant} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}