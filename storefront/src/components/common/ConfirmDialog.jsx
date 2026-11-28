import { Icons, Modal, SlantButton } from '../../ui/kit';

/**
 * ConfirmDialog — confirms destructive actions (cancel reservation, delete review, remove from wishlist, etc.).
 * Phase 6: kit Modal (light panel, serif title, Esc always closes, focus trap and return). Same props and behaviour:
 * while `isLoading` it cannot be dismissed and both buttons are inactive. The confirm button is the split primary;
 * the variant icon keeps its meaning (danger alert, warning, info) next to the message, never colour alone.
 */
const ICONS = {
  danger: { icon: Icons.Alert, color: 'text-danger' },
  warning: { icon: Icons.Warning, color: 'text-warning' },
  info: { icon: Icons.Info, color: 'text-info' },
};

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message = '',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger', // 'danger' | 'warning' | 'info'
  isLoading = false,
}) {
  const v = ICONS[variant] || ICONS.danger;
  const Icon = v.icon;
  return (
    <Modal open={isOpen} onClose={isLoading ? undefined : onClose} title={title} size="md"
      dismissible={!isLoading} escClose={!isLoading}
      footer={(
        <>
          <SlantButton variant="outline" arrow={false} onClick={onClose} disabled={isLoading}>{cancelLabel}</SlantButton>
          <SlantButton onClick={onConfirm} loading={isLoading}>{confirmLabel}</SlantButton>
        </>
      )}>
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 h-6 w-6 shrink-0 ${v.color}`} />
        <p className="text-base leading-relaxed text-ink">{message || title}</p>
      </div>
    </Modal>
  );
}
