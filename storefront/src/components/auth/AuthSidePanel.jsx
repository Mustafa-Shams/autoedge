import { CarImage, Logo, LogoMark, cx } from '../../ui/kit';

/**
 * AuthSidePanel — the one brand panel beside a form or a block of text (sign in, sign up, forgot and reset password,
 * About, Contact). Replaces the large dark panels that held only a logo and one short line (phase-0 audit).
 * Content: the shield and the AUTOEDGE name (kit Logo lockup), the tricolour rule, the tagline "Drive your legacy",
 * a short line for the page (`line`) and the demo note. Token colours only: night gradient with the hatch texture and a
 * faint shield, never a plain black block.
 * `image` (optional, off by default) puts a photo behind the text with a night scrim so the text stays readable.
 * Hidden below 1024px: the form or the page text then uses the full width. `compact` for a box inside a page.
 */
export default function AuthSidePanel({ line, image, compact = false, className = '' }) {
  return (
    <aside aria-label="AutoEdge"
      className={cx('relative hidden overflow-hidden bg-gradient-to-b from-night-2 to-night text-white lg:flex lg:flex-col lg:justify-between',
        compact ? 'lg:p-10' : 'lg:p-14', className)}>
      {image ? (
        <>
          <CarImage src={image} preset="heroMobile" fill markHeight={0} emptyLabel={false} alt="" />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-night via-night/80 to-night/40" />
        </>
      ) : (
        <>
          <span aria-hidden="true" className="ae-hatch absolute inset-0 opacity-60" />
          <span aria-hidden="true" className="pointer-events-none absolute -right-16 bottom-0 opacity-[0.05]">
            <LogoMark height={compact ? 260 : 420} />
          </span>
        </>
      )}
      <span aria-hidden="true" className="absolute inset-y-0 left-0 flex w-2">
        <span className="w-1 bg-stripe" /><span className="w-0.5 bg-white" /><span className="w-0.5 bg-accent" />
      </span>

      <div className="relative"><Logo variant="lockup" size={compact ? 'md' : 'lg'} tone="dark" decorative /></div>

      <div className="relative max-w-sm">
        <span aria-hidden="true" data-testid="tricolour-rule" className="flex h-1 w-24">
          <span className="flex-1 bg-stripe" /><span className="flex-1 bg-white" /><span className="flex-1 bg-accent" />
        </span>
        <p className={cx('ae-display mt-6 uppercase leading-[1.05]', compact ? 'text-3xl' : 'text-5xl')}>Drive your legacy</p>
        {line && <p className={cx('mt-4 text-night-muted', compact ? 'text-sm' : 'text-base')}>{line}</p>}
      </div>

      <p className="ae-label relative text-[11px] text-night-muted">Demo showroom · no real money is involved</p>
    </aside>
  );
}
