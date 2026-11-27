// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useId } from 'react';
import cx from './cx';
import Dialog from './Dialog';
import IconButton from './IconButton';
import { Close } from './icons';

const WIDTHS = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };

/** Centred modal with a serif title, close button and optional footer. Render with `open`. */
export default function Modal({ open, onClose, title, eyebrow, size = 'md', footer, className = '', children }) {
  const titleId = `m${useId().replace(/:/g, '')}`;
  if (!open) return null;
  return (
    <Dialog onClose={onClose} labelledBy={titleId}>
      <div className="flex min-h-full items-end justify-center p-0 sm:items-center sm:p-6"
        onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
        <div className={cx('ae-modal-in relative w-full rounded-t-ae bg-surface shadow-ae-lift sm:rounded-ae', WIDTHS[size], className)}>
          <div className="flex items-start justify-between gap-4 border-b border-line px-6 pb-4 pt-6">
            <div>
              {eyebrow && <p className="ae-label mb-1 text-ink-muted">{eyebrow}</p>}
              <h2 id={titleId} className="ae-display ae-page-title text-ink">{title}</h2>
            </div>
            <IconButton label="Close" onClick={onClose} className="-mr-2 -mt-2"><Close /></IconButton>
          </div>
          <div className="max-h-[70dvh] overflow-y-auto px-6 py-5">{children}</div>
          {footer && <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line px-6 py-4">{footer}</div>}
        </div>
      </div>
    </Dialog>
  );
}
