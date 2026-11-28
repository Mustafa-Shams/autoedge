// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useEffect, useId, useState } from 'react';
import cx from './cx';
import Dialog from './Dialog';
import IconButton from './IconButton';
import { Close } from './icons';
import { usePrefersReducedMotion } from './hooks';

const WIDTHS = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl' };
const EXIT_MS = 180;

/*
 * Modal on the light surface (kit Dialog underneath: focus trap, scroll lock, focus return, aria-modal, Esc).
 * Phones: full-height sheet (the body scrolls, the footer actions stay in view). From 640px: centred panel with a max width. Serif uppercase title (labels the dialog;
 * never an h1), optional eyebrow and description, 44px close button, scrolling body and a footer for the actions.
 * Pass `onSubmit` to make body + footer one <form> (submit buttons in the footer work).
 * Footer rule (every dialog): list Cancel first and the primary last. Phones: both full width, stacked, primary on
 * top. From 640px: two equal columns side by side, primary on the right.
 * `dismissible={false}` (dirty or submitting form) ignores backdrop clicks; Esc and Close still work unless
 * `escClose={false}` (a payment in flight). Enter: fade + short rise; exit plays before unmount. None with reduced motion.
 * Render with `open`.
 */
export default function Modal({
  open, onClose, title, eyebrow, description, size = 'md', footer, onSubmit, dismissible = true, escClose = true,
  className = '', bodyClassName = '', children,
}) {
  const titleId = `m${useId().replace(/:/g, '')}`;
  const reduced = usePrefersReducedMotion();
  const [mounted, setMounted] = useState(open);
  // Opening mounts during render (adjusting state to a prop change); closing keeps it mounted until the exit ends.
  if (open && !mounted) setMounted(true);
  const leaving = mounted && !open;

  useEffect(() => {
    if (!leaving) return undefined;
    const t = setTimeout(() => setMounted(false), reduced ? 0 : EXIT_MS);
    return () => clearTimeout(t);
  }, [leaving, reduced]);

  if (!mounted) return null;
  const Body = onSubmit ? 'form' : 'div';
  const close = () => { if (!leaving) onClose?.(); };
  return (
    <Dialog onClose={close} labelledBy={titleId} escClose={escClose} backdropClose={false}
      className={cx('ae-modal-backdrop', leaving && 'is-leaving')}>
      <div className="flex min-h-full items-end justify-center sm:items-center sm:p-6"
        onMouseDown={(e) => { if (dismissible && e.target === e.currentTarget) close(); }}>
        <Body onSubmit={onSubmit} noValidate={onSubmit ? true : undefined}
          className={cx('ae-modal-panel relative flex w-full flex-col bg-surface text-ink shadow-ae-lift sm:max-h-[calc(100dvh-3rem)] sm:rounded-ae',
            // Phones: a bottom sheet only as tall as its content (scrolls inside when taller than the screen).
            'max-h-dvh rounded-t-ae', WIDTHS[size] || WIDTHS.md, leaving && 'is-leaving', className)}>
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
            <div className="min-w-0">
              {eyebrow && <p className="ae-label mb-1 text-ink-muted">{eyebrow}</p>}
              <h2 id={titleId} className="ae-display text-2xl uppercase leading-tight text-ink sm:text-[1.75rem]">{title}</h2>
              {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
            </div>
            <IconButton label="Close" onClick={close} className="-mr-2 -mt-1 shrink-0"><Close /></IconButton>
          </div>
          <div className={cx('flex-1 overflow-y-auto px-5 py-5 sm:px-6', bodyClassName)}>{children}</div>
          {footer && (
            <div className="ae-modal-footer border-t border-line bg-surface px-5 py-4 sm:px-6">{footer}</div>
          )}
        </Body>
      </div>
    </Dialog>
  );
}
