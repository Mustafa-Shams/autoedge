// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useLayoutEffect, useRef } from 'react';
import cx from './cx';
import { useScrollLock } from './hooks';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/*
 * Base for Modal, Drawer, Lightbox and the site menu. Native <dialog>.showModal() makes the page inert, Tab wraps inside,
 * Esc and the backdrop call onClose, page scroll is locked, and focus returns to the opener on close.
 * Mount it only while open.
 */
export default function Dialog({ onClose, labelledBy, label, className = '', children }) {
  const ref = useRef(null);
  useScrollLock(true);
  useLayoutEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      className={cx('m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto overscroll-contain bg-transparent p-0 text-ink backdrop:bg-night/70', className)}
      onCancel={(e) => { e.preventDefault(); onClose?.(); }}
      onKeyDown={(e) => {
        // Keep Tab and Shift+Tab inside the dialog (native modal dialogs let focus reach the browser UI).
        if (e.key !== 'Tab') return;
        const items = [...ref.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      {children}
    </dialog>
  );
}
