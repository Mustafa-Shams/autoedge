// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useId, useState } from 'react';
import cx from './cx';
import { usePrefersReducedMotion } from './hooks';

/**
 * DemoCard — the customer's AutoEdge Demo Bank card (docs/CARD_SYSTEM.md). Tokens only.
 * Front: chip, "AutoEdge Demo Bank", the grouped 16-digit number, holder and expiry. Back: magnetic stripe, the CVV
 * box and "Demo card, no real money".
 * The whole card is one button: click, Enter or Space flips it (no separate flip button). `aria-pressed` says which
 * side is showing and a polite live region announces the side after each flip. Motion: a CSS 3D turn
 * (.ae-card3d in base.css); with prefers-reduced-motion the sides crossfade instead.
 * `size="compact"` for payment forms. `status="Frozen"` shows a Frozen badge. `cvv` null shows "Unavailable".
 */
export default function DemoCard({
  number = '•••• •••• •••• ••••', holder = 'CARD HOLDER', expiry = '••/••', cvv, status = 'Active', expired = false,
  size = 'full', className = '', onFlip,
}) {
  const [flipped, setFlipped] = useState(false);
  const reduced = usePrefersReducedMotion();
  const live = useId();
  const last4 = number.replace(/\D/g, '').slice(-4);
  const compact = size === 'compact';
  const flip = () => setFlipped((side) => { onFlip?.(!side); return !side; });
  // Enter flips on key down and Space on key up (as a native button does); preventDefault stops the browser's own
  // click so one key press flips exactly once, and stops Space from scrolling the page.
  const onKeyDown = (event) => {
    if (event.key === 'Enter') { event.preventDefault(); flip(); }
    if (event.key === ' ') event.preventDefault();
  };
  const onKeyUp = (event) => {
    if (event.key === ' ') { event.preventDefault(); flip(); }
  };
  const label = `AutoEdge Demo Bank card ending ${last4 || 'unknown'}${status === 'Frozen' ? ', frozen' : ''}${expired ? ', expired' : ''}. `
    + (flipped ? 'Showing the back with the CVV. Press to show the front.' : 'Showing the front. Press to show the back and the CVV.');

  return (
    <div className={cx('w-full', compact ? 'max-w-[300px]' : 'max-w-[380px]', className)}>
      <button type="button" onClick={flip} onKeyDown={onKeyDown} onKeyUp={onKeyUp} aria-pressed={flipped} aria-label={label} aria-describedby={live}
        data-motion={reduced ? 'fade' : 'turn'}
        className={cx('ae-card3d block aspect-[1.586] w-full rounded-ae text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus',
          reduced && 'ae-card3d--fade')}>
        <span className="ae-card3d-inner">
          {/* Front */}
          <span aria-hidden="true" data-side="front"
            className={cx('ae-card3d-face flex flex-col justify-between overflow-hidden rounded-ae bg-gradient-to-br from-night-2 to-night text-white shadow-ae-lift',
              compact ? 'p-4' : 'p-5 sm:p-6')}>
            <span className="flex items-start justify-between gap-3">
              <span className={cx('ae-label text-white', compact ? 'text-[10px]' : 'text-[11px]')}>AutoEdge Demo Bank</span>
              <span className="flex items-center gap-2">
                {status === 'Frozen' && <span className="ae-label rounded-ae-sm bg-white/15 px-1.5 py-0.5 text-[10px] text-white">Frozen</span>}
                {expired && <span className="ae-label rounded-ae-sm bg-white/15 px-1.5 py-0.5 text-[10px] text-white">Expired</span>}
                <span className="flex h-1 w-9"><span className="flex-1 bg-stripe" /><span className="flex-1 bg-white" /><span className="flex-1 bg-accent" /></span>
              </span>
            </span>
            <span className={cx('block rounded-[5px] bg-gradient-to-br from-logo-silver to-night-muted', compact ? 'h-7 w-9' : 'h-8 w-11')}>
              <span className="mx-auto mt-[45%] block h-px w-3/4 bg-night/40" />
            </span>
            <span className={cx('ae-tabular block whitespace-nowrap font-mono tracking-[0.14em] text-white', compact ? 'text-base' : 'text-lg sm:text-xl')}>{number}</span>
            <span className="flex items-end justify-between gap-3">
              <span className="min-w-0">
                <span className="ae-label block text-[9px] text-night-muted">Card holder</span>
                <span className={cx('block truncate font-semibold uppercase tracking-wide', compact ? 'text-xs' : 'text-sm')}>{holder}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="ae-label block text-[9px] text-night-muted">Valid thru</span>
                <span className={cx('ae-tabular block font-mono font-semibold', compact ? 'text-xs' : 'text-sm')}>{expiry}</span>
              </span>
            </span>
          </span>
          {/* Back */}
          <span aria-hidden="true" data-side="back"
            className="ae-card3d-face ae-card3d-back flex flex-col overflow-hidden rounded-ae bg-gradient-to-br from-night to-night-2 text-white shadow-ae-lift">
            <span className={cx('block w-full bg-night', compact ? 'mt-4 h-8' : 'mt-5 h-10')} data-testid="magnetic-stripe" />
            <span className={cx('flex items-center gap-3', compact ? 'mt-3 px-4' : 'mt-4 px-5 sm:px-6')}>
              <span className="h-8 flex-1 rounded-ae-sm bg-paper-2/90" />
              <span className="rounded-ae-sm bg-surface px-3 py-1 text-ink">
                <span className="ae-label block text-[9px] text-ink-muted">CVV</span>
                <span className="ae-tabular block font-mono text-lg font-bold tracking-[0.25em]" data-testid="card-cvv">{cvv || (cvv === null ? '—' : '•••')}</span>
              </span>
            </span>
            {cvv === null && <span className={cx('text-xs text-night-muted', compact ? 'mt-2 px-4' : 'mt-2 px-5 sm:px-6')}>CVV unavailable right now.</span>}
            <span className={cx('mt-auto flex items-end justify-between gap-3', compact ? 'p-4' : 'p-5 sm:p-6')}>
              <span className="ae-label text-[10px] text-night-muted">Demo card, no real money</span>
              <span className="ae-label text-[10px] text-white">AutoEdge Demo Bank</span>
            </span>
          </span>
        </span>
      </button>
      <span id={live} className="sr-only" aria-live="polite">
        {flipped ? `Card back. CVV ${cvv ? cvv.split('').join(' ') : 'unavailable'}.` : 'Card front.'}
      </span>
    </div>
  );
}
