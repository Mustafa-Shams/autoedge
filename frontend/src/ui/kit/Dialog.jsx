// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import cx from './cx';
import { useScrollLock } from './hooks';
import { dialogStack } from './dialogStack';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/*
 * Base for Modal, Drawer, Lightbox and the site menu. Native <dialog>.showModal() makes the page inert, Tab wraps inside,
 * page scroll is locked, and focus returns to the opener on close. Mount it only while open.
 * Esc: a window-level listener closes the topmost open dialog every time, wherever focus is (the native `cancel`
 * event alone is unreliable when focus sits outside the dialog content, e.g. while content is still loading).
 * `escClose={false}` blocks Esc (only while a payment is in flight). `backdropClose={false}` keeps the dialog open
 * when the bare backdrop is clicked (e.g. a dirty form); Esc and the close button still close it.
 */
export default function Dialog({
  onClose, labelledBy, label, escClose = true, backdropClose = true, className = '', children, onMouseDown, ...rest
}) {
  const ref = useRef(null);
  const id = useId();
  const onCloseRef = useRef(onClose);
  const escRef = useRef(escClose);
  const handledAt = useRef(0);
  useEffect(() => { onCloseRef.current = onClose; escRef.current = escClose; });
  useScrollLock(true);

  useLayoutEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    if (!dialog.open) dialog.showModal();
    dialogStack.push(id);
    return () => {
      dialogStack.remove(id);
      if (dialog.open) dialog.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [id]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || !dialogStack.isTop(id)) return;
      e.preventDefault();
      e.stopPropagation();
      handledAt.current = performance.now();
      if (escRef.current) onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [id]);

  return (
    <dialog
      {...rest}
      ref={ref}
      aria-modal="true"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      className={cx('m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto overscroll-contain bg-transparent p-0 text-ink backdrop:bg-night/70', className)}
      onCancel={(e) => {
        // Native cancel (Esc or a platform back gesture). Esc was already handled above; never let the browser close
        // the dialog behind React's back.
        e.preventDefault();
        if (performance.now() - handledAt.current < 100) return;
        if (escRef.current && dialogStack.isTop(id)) onCloseRef.current?.();
      }}
      onMouseDown={(e) => { onMouseDown?.(e); if (backdropClose && e.target === e.currentTarget) onCloseRef.current?.(); }}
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
    >
      {children}
    </dialog>
  );
}
