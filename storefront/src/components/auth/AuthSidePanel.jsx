import { BLANK_PIXEL, PANEL_ART_MEDIA } from '../../config/panelArt';
import { CarImage, Logo, LogoMark, cx } from '../../ui/kit';

/**
 * PanelArt — decorative brand artwork from public/brand (config/panelArt.js). It never delays the form or moves the
 * layout: absolutely positioned, explicit width and height, lazy, async decode, low fetch priority, and a <source>
 * limited to 1024px and up (the panels are hidden below that, so phones fetch nothing). alt="" and aria-hidden.
 */
export function PanelArt({ art, className = '' }) {
  return (
    <picture aria-hidden="true" data-testid="panel-art">
      <source media={PANEL_ART_MEDIA} srcSet={art.src} width={art.width} height={art.height} />
      <img src={BLANK_PIXEL} alt="" aria-hidden="true" width={art.width} height={art.height}
        loading="lazy" decoding="async" fetchPriority="low" draggable="false"
        style={{ objectPosition: art.position }}
        className={cx('absolute inset-0 h-full w-full object-cover', className)} />
    </picture>
  );
}

/**
 * AuthSidePanel — the one brand panel beside a form or a block of text (sign in, sign up, forgot and reset password,
 * About). Content: the shield and the AUTOEDGE name (kit Logo lockup), the tricolour rule, the tagline "Drive your
 * legacy", a short line for the page (`line`) and the demo note. Token colours only.
 * `image`:
 * - none: night gradient with the hatch texture and a faint shield;
 * - a PANEL_ART entry (auth pages use the portrait by default): the artwork with token-colour scrims at the top and
 *   bottom, where the text sits, so the text keeps AA contrast and the shield stays visible in the middle;
 * - a photo URL: the photo with a night scrim.
 * `brandInImage` (About, with the wide artwork): the artwork already shows the shield, "AUTOEDGE" and the tagline, so
 * it is shown whole at 16:9 and only the page line and the demo note follow on a night strip; the lockup name and the
 * tagline stay as screen-reader text.
 * Hidden below 1024px: the form or the page text then uses the full width. `compact` for a box inside a page.
 */
export default function AuthSidePanel({ line, image, compact = false, brandInImage = false, className = '' }) {
  const art = image && typeof image === 'object' ? image : null;

  if (art && brandInImage) {
    return (
      <aside aria-label="AutoEdge" data-testid="auth-side-panel"
        className={cx('relative hidden overflow-hidden bg-night text-white lg:flex lg:flex-col', className)}>
        <div className="relative aspect-video w-full">
          <PanelArt art={art} />
          <span aria-hidden="true" data-testid="panel-scrim" className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-night to-transparent" />
        </div>
        <span aria-hidden="true" className="absolute inset-y-0 left-0 flex w-2">
          <span className="w-1 bg-stripe" /><span className="w-0.5 bg-white" /><span className="w-0.5 bg-accent" />
        </span>
        <div className="relative px-8 pb-6 pt-2">
          <p className="sr-only">AutoEdge. Drive your legacy.</p>
          {line && <p className="text-sm text-white">{line}</p>}
          <p className="ae-label mt-3 text-[11px] text-night-muted">Demo showroom · no real money is involved</p>
        </div>
      </aside>
    );
  }

  return (
    <aside aria-label="AutoEdge" data-testid="auth-side-panel"
      className={cx('relative hidden overflow-hidden bg-gradient-to-b from-night-2 to-night text-white lg:flex lg:flex-col lg:justify-between',
        compact ? 'lg:p-10' : 'lg:p-14', className)}>
      {art ? (
        <>
          <PanelArt art={art} />
          <span aria-hidden="true" data-testid="panel-scrim" className="absolute inset-0">
            <span className="absolute inset-y-0 left-0 w-3/4 bg-gradient-to-r from-night/80 via-night/40 to-transparent" />
            <span className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-night/90 via-night/60 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-night via-night/90 to-transparent" />
          </span>
        </>
      ) : image ? (
        <>
          <CarImage src={image} preset="heroMobile" fill markHeight={0} emptyLabel={false} alt="" />
          <span aria-hidden="true" data-testid="panel-scrim" className="absolute inset-0 bg-gradient-to-t from-night via-night/80 to-night/40" />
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
        {line && <p className={cx('mt-4', art ? 'text-white' : 'text-night-muted', compact ? 'text-sm' : 'text-base')}>{line}</p>}
      </div>

      <p className="ae-label relative text-[11px] text-night-muted">Demo showroom · no real money is involved</p>
    </aside>
  );
}
