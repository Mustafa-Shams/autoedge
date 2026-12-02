// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useId, useState } from 'react';
import cx from './cx';
import { usePrefersReducedMotion } from './hooks';

/*
 * Card artwork (one design on both faces, inline SVG and CSS only, colours from tokens):
 * - a red band leaning like "\" at the same 30° as the split buttons (skewX(30deg) in base.css), with a thin green and
 *   a thin white line beside it (green, white, red: the flag order);
 * - a faint shield and concentric rings across the whole card, low opacity so text stays readable.
 * The band sits on the right of the front and on the left of the back (where the front's right edge lands after the
 * flip), with the same slant, so the flip reads as one object and nothing looks mirrored.
 * Geometry: viewBox 0 0 100 63 (the card's 1.586 ratio), so x is a percentage of the width. The slant offset over the
 * card height is tan(30°) × 63 = 36.4. Front: the green line's left edge runs from x = 59.4 at the top to 95.8 at the
 * bottom. Back: the band's lines end at x = -7.1 at the top and 29.3 at the bottom. Text never reaches them (checked
 * against every text box in Chrome at 1280 and 390, full and compact card).
 */
const SLANT = 36.4;
const FRONT_EDGE = 64;        // front band's left edge at the top (%)
const BACK_EDGE = -12;        // back band's right edge at the top (%): it rises from the bottom-left corner

function Band({ side }) {
  const front = side === 'front';
  // Each strip is a parallelogram: [x at the top, width]; the bottom is shifted right by SLANT.
  const strips = front
    ? [['band', FRONT_EDGE, 100], ['white', FRONT_EDGE - 2.2, 1.1], ['green', FRONT_EDGE - 4.6, 1.6]]
    : [['band', BACK_EDGE - 100, 100], ['white', BACK_EDGE + 1.1, 1.1], ['green', BACK_EDGE + 3.3, 1.6]];
  const fill = { band: 'var(--ae-accent)', white: 'var(--ae-card-soft-white)', green: 'var(--ae-stripe)' };
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 100 63" preserveAspectRatio="none" data-part="band"
      className="ae-cardart-band pointer-events-none absolute inset-0 h-full w-full">
      {strips.map(([name, x, w]) => (
        <polygon key={name} data-strip={name} fill={fill[name]}
          points={`${x},0 ${x + w},0 ${x + w + SLANT},63 ${x + SLANT},63`} />
      ))}
    </svg>
  );
}

function Watermark() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 400 252" preserveAspectRatio="xMidYMid slice" data-part="watermark"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]">
      <g fill="none" stroke="var(--ae-card-soft-white)" strokeWidth="1.2">
        {[40, 70, 100, 130, 160, 190, 220].map((r) => <circle key={r} cx="200" cy="126" r={r} />)}
      </g>
      <path fill="var(--ae-card-soft-white)" fillRule="evenodd"
        d="M200 46 L250 62 V110 C250 150 228 180 200 196 C172 180 150 150 150 110 V62 Z
           M200 60 L238 72 V110 C238 142 221 166 200 180 C179 166 162 142 162 110 V72 Z" />
    </svg>
  );
}

function Chip({ compact }) {
  return (
    <span aria-hidden="true" data-part="chip"
      className={cx('ae-cardart-chip relative block overflow-hidden rounded-[5px] bg-gradient-to-br from-card-chip to-card-chip-dark',
        compact ? 'h-7 w-9' : 'h-8 w-11')}>
      <span className="absolute inset-x-0 top-1/3 h-px bg-card-chip-dark/70" />
      <span className="absolute inset-x-0 top-2/3 h-px bg-card-chip-dark/70" />
      <span className="absolute inset-y-0 left-1/2 w-px bg-card-chip-dark/70" />
    </span>
  );
}

const STATE_BG = {
  active: 'from-night-2 to-night',
  expired: 'from-night-2 to-night',
  frozen: 'from-card-slate to-card-slate-2',
};

/**
 * DemoCard — the customer's AutoEdge Demo Bank card (docs/CARD_SYSTEM.md). Tokens only, no raster image, no card
 * network logo.
 * Front: chip, "AutoEdge Demo Bank", the grouped 16-digit number, holder and expiry, all on the dark side, band on the
 * right. Back: magnetic stripe, signature strip and CVV box, "Demo card, no real money", band on the left.
 * States: active; frozen (slate base, grey band, clear "Frozen" label); expired (muted band, "Expired" label).
 * The whole card is one button: click, Enter or Space flips it (no separate flip button). `aria-pressed` says which
 * side is showing and a polite live region announces the side after each flip. Motion: a CSS 3D turn
 * (.ae-card3d in base.css); with prefers-reduced-motion the sides crossfade instead (each face is opaque).
 * `size="compact"` for payment forms. `cvv` null shows "CVV unavailable".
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
  const state = status === 'Frozen' ? 'frozen' : expired ? 'expired' : 'active';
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
  const label = `AutoEdge Demo Bank card ending ${last4 || 'unknown'}${state === 'frozen' ? ', frozen' : ''}${expired ? ', expired' : ''}. `
    + (flipped ? 'Showing the back with the CVV. Press to show the front.' : 'Showing the front. Press to show the back and the CVV.');
  const face = cx('ae-card3d-face overflow-hidden rounded-ae bg-gradient-to-br text-white shadow-ae-lift', STATE_BG[state]);
  const pad = compact ? 'p-4' : 'p-5 sm:p-6';
  const muted = state === 'frozen' ? 'text-card-soft-white/80' : 'text-night-muted';
  const labels = [state === 'frozen' && 'Frozen', expired && 'Expired'].filter(Boolean);
  const badge = labels.length > 0 && (
    <span className="flex flex-wrap gap-1.5">
      {labels.map((text) => (
        <span key={text} data-part="state-label"
          className="ae-label inline-flex items-center gap-1 rounded-ae-sm bg-card-soft-white px-1.5 py-0.5 text-[10px] text-ink">
          {text === 'Frozen' && (
            <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M8 1v14M2 4.5l12 7M2 11.5l12-7" />
            </svg>
          )}
          {text}
        </span>
      ))}
    </span>
  );

  return (
    <div className={cx('w-full', compact ? 'max-w-[300px]' : 'max-w-[380px]', className)}>
      <button type="button" onClick={flip} onKeyDown={onKeyDown} onKeyUp={onKeyUp} aria-pressed={flipped} aria-label={label} aria-describedby={live}
        data-motion={reduced ? 'fade' : 'turn'} data-state={state}
        className={cx('ae-card3d block aspect-[1.586] w-full rounded-ae text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus',
          reduced && 'ae-card3d--fade')}>
        <span className="ae-card3d-inner">
          {/* Front: text on the dark side, band on the right */}
          <span aria-hidden="true" data-side="front" className={face}>
            <Watermark />
            <Band side="front" />
            <span className={cx('relative flex h-full flex-col justify-between', pad)}>
              <span className={cx('ae-label block self-start text-white', compact ? 'text-[9px]' : 'text-[11px]')}>AutoEdge Demo Bank</span>
              {/* The state label sits beside the chip, well clear of the band. */}
              <span className="flex items-center gap-3">
                <Chip compact={compact} />
                {badge}
              </span>
              <span data-part="number"
                className={cx('ae-tabular block self-start whitespace-nowrap font-mono tracking-[0.1em] text-white', compact ? 'text-[15px]' : 'text-lg')}>
                {number}
              </span>
              <span className="flex max-w-[80%] items-end gap-5">
                <span className="min-w-0" data-part="holder">
                  <span className={cx('ae-label block whitespace-nowrap text-[9px]', muted)}>Card holder</span>
                  <span className={cx('block truncate font-semibold uppercase tracking-wide', compact ? 'text-xs' : 'text-sm')}>{holder}</span>
                </span>
                <span className="shrink-0" data-part="expiry">
                  <span className={cx('ae-label block whitespace-nowrap text-[9px]', muted)}>Valid thru</span>
                  <span className={cx('ae-tabular block font-mono font-semibold', compact ? 'text-xs' : 'text-sm')}>{expiry}</span>
                </span>
              </span>
            </span>
          </span>
          {/* Back: the same watermark and band (on the left), magnetic stripe, CVV */}
          <span aria-hidden="true" data-side="back" className={cx(face, 'ae-card3d-back')}>
            <Watermark />
            <Band side="back" />
            <span className="relative flex h-full flex-col">
              <span className={cx('block w-full bg-card-magstripe', compact ? 'mt-4 h-8' : 'mt-5 h-10')} data-testid="magnetic-stripe" />
              <span className={cx('flex items-center gap-3 pl-[30%]', compact ? 'mt-3 pr-4' : 'mt-4 pr-5 sm:pr-6')}>
                <span className="h-8 flex-1 rounded-ae-sm bg-card-soft-white/90" />
                <span className="rounded-ae-sm bg-card-soft-white px-3 py-1 text-ink">
                  <span className="ae-label block text-[9px] text-ink-muted">CVV</span>
                  <span className="ae-tabular block font-mono text-lg font-bold tracking-[0.25em]" data-testid="card-cvv">{cvv || (cvv === null ? '—' : '•••')}</span>
                </span>
              </span>
              {cvv === null && <span className={cx('pl-[30%] text-xs', muted, compact ? 'mt-2 pr-4' : 'mt-2 pr-5')}>CVV unavailable right now.</span>}
              <span className={cx('mt-auto flex flex-col items-end gap-1 text-right', pad)}>
                {badge}
                <span className={cx('ae-label text-[10px]', muted)}>Demo card, no real money</span>
                <span className="ae-label text-[10px] text-white">AutoEdge Demo Bank</span>
              </span>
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
