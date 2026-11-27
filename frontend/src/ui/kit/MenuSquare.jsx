// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';

/** Accent square at the right of the header; hamburger morphs into an X while `open`. */
export default function MenuSquare({ open = false, onClick, controls, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controls}
      aria-label={open ? 'Close menu' : 'Open menu'}
      className={cx('inline-flex h-14 w-14 shrink-0 items-center justify-center bg-accent text-white transition-colors duration-300 hover:bg-accent-hover', className)}
    >
      <span className="ae-burger" aria-hidden="true"><span /><span /><span /></span>
    </button>
  );
}
