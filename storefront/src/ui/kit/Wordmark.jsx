// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';

/*
 * AutoEdge's own mark: a square monogram (A with a green right leg, and E) and a tracked serif wordmark.
 * Drawn for this project. Inherits `currentColor`; the green leg is the brand stripe (decorative).
 */
export function Monogram({ className = 'h-9 w-9', title }) {
  return (
    <svg viewBox="0 0 40 40" className={className} role={title ? 'img' : undefined} aria-label={title}
      aria-hidden={title ? undefined : true} focusable="false">
      <rect x="1" y="1" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M8 31 L15.5 9" stroke="currentColor" strokeWidth="2.5" />
      <path d="M15.5 9 L23 31" stroke="var(--ae-stripe)" strokeWidth="2.5" />
      <path d="M11 23 H20" stroke="currentColor" strokeWidth="2.5" />
      <path d="M26.5 9 V31 M25.25 9 H33 M26.5 20 H31.5 M25.25 31 H33" stroke="currentColor" strokeWidth="2.5" />
    </svg>
  );
}

export default function Wordmark({ className = '', showMonogram = true, label = 'AutoEdge' }) {
  return (
    <span className={cx('inline-flex items-center gap-3', className)} aria-label={label} role="img">
      {showMonogram && <Monogram />}
      <span aria-hidden="true" className="font-display text-xl uppercase tracking-[0.28em]">AutoEdge</span>
    </span>
  );
}
