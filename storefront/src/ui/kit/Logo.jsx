// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useId } from 'react';
import cx from './cx';

/*
 * AutoEdge logo, inlined from the owner-supplied docs/logo/autoedge-shield-final.svg (not redrawn):
 * white shield with a silver-grey outline, diagonal Italian flag on the left half, faint hatching on the right half,
 * and a stacked "A" over "E" kept as the supplied outlined Cinzel SemiBold paths.
 * Colours come from tokens (stripe, accent, logo-silver, logo-ink). Clip-path ids are prefixed per instance so the
 * header, menu and footer can render it on the same page.
 *
 *   <Logo />                          mark only (shield)
 *   <Logo variant="lockup" />         shield + "AUTOEDGE" (Cinzel 600) + "CAR SHOWROOM" (Cinzel 400)
 *   size: xs | sm | md | lg | xl      tone: light (ink wordmark) | dark (white wordmark)
 */
const SHIELD = 'M50 4 Q70 8 90 18 L90 62 C90 92 70 108 50 116 C30 108 10 92 10 62 L10 18 Q30 8 50 4 Z';
const GLYPH_A = 'M356 -718 645 -68Q660 -38 683 -25Q707 -10 730 -10H738V0H451V-10H460Q479 -10 494 -27Q508 -42 499 -70L444 -212H197L141 -73Q133 -53 138.0 -39.0Q143 -25 155.0 -17.5Q167 -10 179 -10H188V0H-22V-10H-13Q10 -10 35 -25Q56 -37 71 -65L302 -596Q304 -600 310.5 -615.5Q317 -631 325.5 -651.0Q334 -671 340.0 -689.5Q346 -708 347 -718ZM323 -521 213 -250H429Z';
const GLYPH_E = 'M582 -190 532 0H48V-10H61Q87 -10 105.5 -28.5Q124 -47 125 -73V-627Q124 -653 105.5 -671.5Q87 -690 61 -690H48V-700H399Q421 -700 445.5 -703.0Q470 -706 491.0 -710.0Q512 -714 521 -718V-560H511V-574Q511 -612 487 -637Q467 -657 436 -661H247V-364H391Q422 -365 443.0 -386.0Q464 -407 464 -438V-448H474V-242H464V-253Q464 -284 443.0 -305.0Q422 -326 391 -326H247V-39H381Q432 -39 469.0 -57.5Q506 -76 531.0 -110.5Q556 -145 572 -190Z';
// Same 20 hatching lines as the source: (53, -60+10i) → (100, -18+10i).
const HATCH = Array.from({ length: 20 }, (_, i) => -60 + 10 * i);

const MARK_HEIGHT = { xs: 20, sm: 32, md: 48, lg: 64, xl: 120 };
const WORD = { xs: 'text-[11px]', sm: 'text-[15px]', md: 'text-[20px]', lg: 'text-[26px]', xl: 'text-[48px]' };
// The tagline is unreadable at the 32px lockup on narrow phones, so it is hidden below 480px there.
const SUB = { xs: 'hidden', sm: 'text-[8.5px] max-[479px]:hidden', md: 'text-[9.5px]', lg: 'text-[11px]', xl: 'text-[17px]' };
const GAP = { xs: 'gap-1.5', sm: 'gap-2.5', md: 'gap-3', lg: 'gap-4', xl: 'gap-6' };

export function LogoMark({ height = 48, className = '', title }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const inner = `ae-logo-${uid}-inner`;
  const right = `ae-logo-${uid}-right`;
  return (
    <svg viewBox="-4 -2 108 124" height={height} width={(height * 108) / 124} className={cx('shrink-0', className)}
      role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} focusable="false">
      <defs>
        <clipPath id={inner}><path d={SHIELD} transform="translate(50 62) scale(.86) translate(-50 -62)" /></clipPath>
        <clipPath id={right}><rect x="53" y="0" width="60" height="130" /></clipPath>
      </defs>
      <path d={SHIELD} fill="white" stroke="var(--ae-logo-silver)" strokeWidth="2.6" strokeLinejoin="round" />
      <g clipPath={`url(#${inner})`}>
        <polygon points="0,0 50,0 50,50 0,5" fill="var(--ae-stripe)" />
        <polygon points="0,41 50,86 50,130 0,130" fill="var(--ae-accent)" />
        <g clipPath={`url(#${right})`} stroke="var(--ae-logo-silver)" strokeWidth="1.7" opacity="0.22">
          {HATCH.map((y) => <line key={y} x1="53" y1={y} x2="100" y2={y + 42} />)}
        </g>
      </g>
      <path d={GLYPH_A} fill="var(--ae-logo-ink)" transform="translate(58.04 53.00) scale(0.03621)" />
      <path d={GLYPH_E} fill="var(--ae-logo-ink)" transform="translate(59.59 86.00) scale(0.03621)" />
    </svg>
  );
}

export default function Logo({ variant = 'mark', size = 'md', tone = 'light', label = 'AutoEdge', decorative = false, className = '' }) {
  const height = MARK_HEIGHT[size] || MARK_HEIGHT.md;
  const a11y = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': variant === 'lockup' ? `${label} Car Showroom` : label };
  if (variant !== 'lockup') {
    return <span {...a11y} className={cx('inline-flex', className)}><LogoMark height={height} /></span>;
  }
  return (
    <span {...a11y} className={cx('inline-flex items-center', GAP[size] || GAP.md, tone === 'dark' ? 'text-white' : 'text-ink', className)}>
      <LogoMark height={height} />
      <span className="flex flex-col items-start leading-none" aria-hidden="true">
        <span className={cx('font-brand font-semibold uppercase tracking-[0.3em] mr-[-0.3em]', WORD[size] || WORD.md)}>AutoEdge</span>
        <span className={cx('font-brand font-normal uppercase tracking-[0.34em] mr-[-0.34em] mt-[0.45em]', tone === 'dark' ? 'text-night-muted' : 'text-ink-muted', SUB[size] || SUB.md)}>Car Showroom</span>
      </span>
    </span>
  );
}
