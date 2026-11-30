// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useId } from 'react';
import cx from './cx';
import Dialog from './Dialog';
import IconButton from './IconButton';
import { Close } from './icons';

const SIDES = {
  right: 'ml-auto h-full w-[min(26rem,100%)] ae-drawer-right',
  left: 'mr-auto h-full w-[min(26rem,100%)] ae-drawer-left',
  bottom: 'mt-auto w-full max-h-[85dvh] ae-drawer-bottom',
};

/** Side or bottom sheet (e.g. mobile filters). Render with `open`. */
export default function Drawer({ open, onClose, title, side = 'right', footer, className = '', children }) {
  const titleId = `d${useId().replace(/:/g, '')}`;
  if (!open) return null;
  return (
    <Dialog onClose={onClose} labelledBy={titleId}>
      <div className="flex h-full" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
        <div className={cx('flex flex-col bg-surface shadow-ae-lift', SIDES[side] || SIDES.right, className)}>
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
            <h2 id={titleId} className="ae-label text-ink">{title}</h2>
            <IconButton label="Close" onClick={onClose} className="-mr-2"><Close /></IconButton>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex gap-3 border-t border-line px-5 py-4">{footer}</div>}
        </div>
      </div>
    </Dialog>
  );
}
