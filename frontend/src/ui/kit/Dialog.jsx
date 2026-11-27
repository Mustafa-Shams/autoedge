// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useLayoutEffect, useRef } from 'react';
import cx from './cx';
import { useScrollLock } from './hooks';

/*
 * Base for Modal, Drawer and Lightbox. Native <dialog>.showModal() makes the page inert (focus stays inside),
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
      className={cx('m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 text-ink backdrop:bg-night/70', className)}
      onCancel={(e) => { e.preventDefault(); onClose?.(); }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
    >
      {children}
    </dialog>
  );
}
