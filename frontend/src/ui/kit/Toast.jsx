// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useEffect, useRef } from 'react';
import cx from './cx';
import Alert from './Alert';

/*
 * Toast: a kit Alert on a white card, fixed at the bottom (centred on phones, bottom-right from 640px), above page
 * content but below dialogs. Rises in (none with reduced motion). `duration` (ms) hides it automatically; hovering or
 * focusing it pauses the timer. Always dismissible. Render with `open`.
 */
export default function Toast({ open, tone = 'success', title, onClose, duration = 6000, className = '', children }) {
  const timer = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });

  const start = () => {
    if (!duration) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onCloseRef.current?.(), duration);
  };
  const stop = () => clearTimeout(timer.current);

  useEffect(() => {
    if (!open || !duration) return undefined;
    timer.current = setTimeout(() => onCloseRef.current?.(), duration);
    return () => clearTimeout(timer.current);
  }, [open, duration]);

  if (!open) return null;
  return (
    <div className={cx('ae-toast fixed inset-x-4 bottom-4 z-40 sm:inset-x-auto sm:right-6 sm:w-[24rem]', className)}
      onMouseEnter={stop} onMouseLeave={start} onFocus={stop} onBlur={start}>
      <Alert tone={tone} title={title} onDismiss={onClose} className="bg-surface shadow-ae-lift">{children}</Alert>
    </div>
  );
}
