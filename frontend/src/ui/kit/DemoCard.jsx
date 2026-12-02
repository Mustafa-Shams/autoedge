// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useId, useState } from 'react';
import cx from './cx';
import { usePrefersReducedMotion } from './hooks';

/*
 * DemoCard artwork: the owner-approved mock-up, drawn exactly (card-styling-v2). Each face is one SVG in a 300 × 189
 * viewBox, scaled to the card (full or compact), so the compact card in the payment forms is the same artwork.
 * Layers: base, rings, shield (and the "AE" monogram on the front), band and lines, then all text on top. The band is a
 * slanted stripe crossing the whole card on the RIGHT of both faces (not mirrored); text may pass over it.
 * Colours come from tokens only (CSS variables): base night, band accent (brand red), line stripe (brand green), white
 * card-soft-white, chip card-chip / card-chip-dark, magnetic stripe card-magstripe, CVV box surface with ink-muted
 * caption and ink digits. Opacity values are the mock-up's.
 */
const V = (token) => `var(--ae-${token})`;
const SANS = { fontFamily: V('font-sans') };
const MONO = { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace' };
const SERIF = { fontFamily: 'Georgia, "Times New Roman", serif' };

// State colours: active as the mock-up; frozen = slate base, grey band, lines and chip; expired = muted band and chip.
const LOOK = {
  active: { base: 'night', band: 'accent', bandOpacity: 0.92, green: 'stripe', greenOpacity: 1, white: 0.6, chip: 1 },
  frozen: { base: 'card-slate-2', band: 'logo-silver', bandOpacity: 0.45, green: 'logo-silver', greenOpacity: 0.6, white: 0.35, chip: 0.55, grey: true },
  expired: { base: 'night', band: 'accent', bandOpacity: 0.4, green: 'stripe', greenOpacity: 0.45, white: 0.3, chip: 0.5 },
};

const poly = (points) => points.map(([x, y]) => `${x},${y}`).join(' ');
const FRONT = {
  band: [[216, 0], [258, 0], [178, 189], [136, 189]],
  green: [[206, 0], [212, 0], [132, 189], [126, 189]],
  white: [[262, 0], [265, 0], [185, 189], [182, 189]],
};
const BACK = {
  band: [[246, 0], [288, 0], [208, 189], [166, 189]],
  green: [[236, 0], [242, 0], [162, 189], [156, 189]],
};
const EXPIRY_X = 210;   // "VALID THRU" and the expiry (moved from the mock-up's 130 for a clear gap after the name)
const SHIELD_FRONT = 'M242 38 L292 54 L292 108 Q292 144 242 166 Q192 144 192 108 L192 54 Z';
const SHIELD_BACK = 'M60 68 L110 84 L110 138 Q110 174 60 196 Q10 174 10 138 L10 84 Z';

function Base({ look, clip }) {
  return (
    <>
      <defs><clipPath id={clip}><rect width="300" height="189" rx="14" /></clipPath></defs>
      <rect data-part="base" width="300" height="189" rx="14" fill={V(look.base)} />
    </>
  );
}

function Edge() {
  return <rect data-part="edge" x="0.25" y="0.25" width="299.5" height="188.5" rx="14" fill="none"
    stroke={V('card-soft-white')} strokeOpacity="0.12" strokeWidth="0.5" />;
}

function Band({ shape, look }) {
  return (
    <g data-part="band">
      <polygon data-strip="band" points={poly(shape.band)} fill={V(look.band)} fillOpacity={look.bandOpacity} />
      <polygon data-strip="green" points={poly(shape.green)} fill={V(look.green)} fillOpacity={look.greenOpacity} />
      {shape.white && <polygon data-strip="white" points={poly(shape.white)} fill={V('card-soft-white')} fillOpacity={look.white} />}
    </g>
  );
}

const SMALL = { ...SANS, fontSize: 8, letterSpacing: 1.5 };

/** "Frozen" (with a snowflake) and / or "Expired" labels: soft-white pills with ink text, starting at (x, y). */
const LABEL_WIDTH = { Frozen: 58, Expired: 50 };

function StateLabels({ labels, x, y }) {
  // Each label starts after the ones before it (6 units apart).
  const starts = labels.map((_, i) => x + labels.slice(0, i).reduce((sum, text) => sum + LABEL_WIDTH[text] + 6, 0));
  return (
    <g data-part="state-labels">
      {labels.map((text, i) => {
        const width = LABEL_WIDTH[text];
        const at = starts[i];
        return (
          <g key={text} data-part="state-label" data-label={text}>
            <rect x={at} y={y} width={width} height="15" rx="3" fill={V('card-soft-white')} />
            {text === 'Frozen' && (
              <path d={`M${at + 9} ${y + 3} v9 M${at + 5.1} ${y + 5.25} l7.8 4.5 M${at + 5.1} ${y + 9.75} l7.8 -4.5`}
                stroke={V('ink')} strokeWidth="1.1" strokeLinecap="round" fill="none" />
            )}
            <text x={text === 'Frozen' ? at + 16 : at + 6} y={y + 10.5} fill={V('ink')} style={{ ...SANS, fontSize: 8, fontWeight: 600, letterSpacing: 1 }}>
              {text.toUpperCase()}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function Front({ number, holder, expiry, look, labels, clip }) {
  // The holder name sits at x 18; a name longer than 14 characters is compressed to 104 units (ends by x 122).
  // "VALID THRU" and the expiry sit at x 210 (card-name-gap, owner): the band and its lines cover about x 138-206 at that
  // height, so x 210 is the nearest dark space right of the thin white line, with a clear gap after any name.
  const long = holder.length > 14;
  return (
    <svg viewBox="0 0 300 189" className="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false" data-face-art="front">
      <Base look={look} clip={clip} />
      <g clipPath={`url(#${clip})`}>
        <g data-part="rings" fill="none" stroke={V('card-soft-white')} strokeWidth="1">
          <circle cx="242" cy="94" r="120" strokeOpacity="0.05" />
          <circle cx="242" cy="94" r="90" strokeOpacity="0.06" />
          <circle cx="242" cy="94" r="60" strokeOpacity="0.07" />
        </g>
        <path data-part="shield" d={SHIELD_FRONT} fill={V('card-soft-white')} fillOpacity="0.04"
          stroke={V('card-soft-white')} strokeOpacity="0.18" strokeWidth="1.2" />
        <text data-part="monogram" x="242" y="114" textAnchor="middle" fill={V('card-soft-white')} fillOpacity="0.14"
          style={{ ...SERIF, fontSize: 44, fontWeight: 500 }}>AE</text>
        <Band shape={FRONT} look={look} />
      </g>
      <Edge />
      <text x="18" y="28" fill={V('card-soft-white')} style={{ ...SANS, fontSize: 11, fontWeight: 500, letterSpacing: 2 }}>AUTOEDGE DEMO BANK</text>
      <g data-part="chip" opacity={look.chip}>
        <rect x="18" y="44" width="38" height="28" rx="5" fill={V(look.grey ? 'logo-silver' : 'card-chip')} />
        <path d="M18 58 H56 M37 44 V72" stroke={V(look.grey ? 'status-scheduled' : 'card-chip-dark')} strokeWidth="1" />
      </g>
      {labels.length > 0 && <StateLabels labels={labels} x={64} y={50.5} />}
      <text data-part="number" x="18" y="116" fill={V('card-soft-white')} style={{ ...MONO, fontSize: 17, letterSpacing: 2 }}>{number}</text>
      {/* Small labels at 80% (owner, card-styling-v2: raised from the mock-up's 60% for contrast) */}
      <text data-part="label-holder" x="18" y="146" fill={V('card-soft-white')} fillOpacity="0.8" style={SMALL}>CARD HOLDER</text>
      <text data-part="holder" x="18" y="160" fill={V('card-soft-white')} style={{ ...SANS, fontSize: 11, fontWeight: 500, letterSpacing: 1 }}
        {...(long ? { textLength: 104, lengthAdjust: 'spacingAndGlyphs' } : {})}>{holder}</text>
      <text data-part="label-expiry" x={EXPIRY_X} y="146" fill={V('card-soft-white')} fillOpacity="0.8" style={SMALL}>VALID THRU</text>
      <text data-part="expiry" x={EXPIRY_X} y="160" fill={V('card-soft-white')} style={{ ...SANS, fontSize: 11, fontWeight: 500 }}>{expiry}</text>
    </svg>
  );
}

function Back({ cvv, look, labels, clip }) {
  return (
    <svg viewBox="0 0 300 189" className="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false" data-face-art="back">
      <Base look={look} clip={clip} />
      <g clipPath={`url(#${clip})`}>
        <g data-part="rings" fill="none" stroke={V('card-soft-white')} strokeWidth="1">
          <circle cx="60" cy="126" r="130" strokeOpacity="0.05" />
          <circle cx="60" cy="126" r="95" strokeOpacity="0.06" />
        </g>
        <path data-part="shield" d={SHIELD_BACK} fill={V('card-soft-white')} fillOpacity="0.04"
          stroke={V('card-soft-white')} strokeOpacity="0.18" strokeWidth="1.2" />
        <rect data-testid="magnetic-stripe" x="0" y="24" width="300" height="36" fill={V('card-magstripe')} />
        <Band shape={BACK} look={look} />
      </g>
      <Edge />
      <rect data-part="signature" x="18" y="80" width="150" height="28" rx="3" fill={V('card-soft-white')} />
      <rect data-part="cvv-box" x="180" y="74" width="70" height="40" rx="4" fill={V('surface')} />
      <text x="215" y="88" textAnchor="middle" fill={V('ink-muted')} style={{ ...SANS, fontSize: 8, letterSpacing: 2 }}>CVV</text>
      <text data-testid="card-cvv" x="215" y="106" textAnchor="middle" fill={V('ink')} style={{ ...MONO, fontSize: 15, fontWeight: 500, letterSpacing: 3 }}>
        {cvv || (cvv === null ? '—' : '•••')}
      </text>
      {cvv === null && (
        <text x="215" y="126" textAnchor="middle" fill={V('card-soft-white')} fillOpacity="0.8" style={{ ...SANS, fontSize: 7 }}>CVV unavailable right now.</text>
      )}
      {labels.length > 0 && <StateLabels labels={labels} x={18} y={134} />}
      <text x="18" y="162" fill={V('card-soft-white')} fillOpacity="0.8" style={SMALL}>DEMO CARD, NO REAL MONEY</text>
      {/* 65% (owner, card-styling-v2: raised from the mock-up's 50% for contrast) */}
      <text data-part="back-bank" x="18" y="176" fill={V('card-soft-white')} fillOpacity="0.65" style={SMALL}>AUTOEDGE DEMO BANK</text>
    </svg>
  );
}

/**
 * DemoCard — the customer's AutoEdge Demo Bank card (docs/CARD_SYSTEM.md). Tokens only, no raster image, no card
 * network mark. Same artwork for `size="full"` (Bank page) and `size="compact"` (payment forms), scaled.
 * States: active; frozen (slate base, grey band, lines and chip, "Frozen" label); expired (muted band and chip,
 * "Expired" label). `cvv` null shows "CVV unavailable".
 * The whole card is one button: click, Enter or Space flips it (no separate flip button). `aria-pressed` says which
 * side is showing and a polite live region announces the side after each flip. Motion: a CSS 3D turn
 * (.ae-card3d in base.css); with prefers-reduced-motion the sides crossfade instead (each face is fully opaque).
 */
export default function DemoCard({
  number = '•••• •••• •••• ••••', holder = 'CARD HOLDER', expiry = '••/••', cvv, status = 'Active', expired = false,
  size = 'full', className = '', onFlip,
}) {
  const [flipped, setFlipped] = useState(false);
  const reduced = usePrefersReducedMotion();
  const id = useId().replace(/:/g, '');
  const last4 = number.replace(/\D/g, '').slice(-4);
  const compact = size === 'compact';
  const state = status === 'Frozen' ? 'frozen' : expired ? 'expired' : 'active';
  const look = LOOK[state];
  const labels = [state === 'frozen' && 'Frozen', expired && 'Expired'].filter(Boolean);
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
  // Corner radius 14 in the 300 × 189 viewBox, as a share of the card so it scales with it.
  const radius = 'rounded-[4.667%/7.407%]';
  const face = cx('ae-card3d-face overflow-hidden shadow-ae-lift', radius);

  return (
    <div className={cx('w-full', compact ? 'max-w-[300px]' : 'max-w-[380px]', className)}>
      <button type="button" onClick={flip} onKeyDown={onKeyDown} onKeyUp={onKeyUp} aria-pressed={flipped} aria-label={label}
        aria-describedby={`${id}-live`} data-motion={reduced ? 'fade' : 'turn'} data-state={state} data-size={size}
        className={cx('ae-card3d block aspect-[300/189] w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus',
          radius, reduced && 'ae-card3d--fade')}>
        <span className="ae-card3d-inner">
          <span aria-hidden="true" data-side="front" className={face}>
            <Front number={number} holder={holder} expiry={expiry} look={look} labels={labels} clip={`${id}-front`} />
          </span>
          <span aria-hidden="true" data-side="back" className={cx(face, 'ae-card3d-back')}>
            <Back cvv={cvv} look={look} labels={labels} clip={`${id}-back`} />
          </span>
        </span>
      </button>
      <span id={`${id}-live`} className="sr-only" aria-live="polite">
        {flipped ? `Card back. CVV ${cvv ? cvv.split('').join(' ') : 'unavailable'}.` : 'Card front.'}
      </span>
    </div>
  );
}
