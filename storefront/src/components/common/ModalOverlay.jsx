import { Dialog } from '../../ui/kit';

/**
 * ModalOverlay — legacy wrapper kept for the account pages that still render their own panel (bank top-up, garage).
 * Now built on the kit Dialog, so Esc closes it every time (window-level listener), focus is trapped and returns to
 * the opener, and page scroll is locked. `onDismiss` undefined = cannot be dismissed (e.g. while processing).
 * Backdrop clicks are still decided by the caller's onClick, as before.
 */
export default function ModalOverlay({ onDismiss, children, className = '', ...props }) {
  return (
    <Dialog onClose={onDismiss} escClose={Boolean(onDismiss)} backdropClose={false} label={props['aria-label']}
      className={`border-0 text-inherit ${className}`} {...props}>
      {children}
    </Dialog>
  );
}
