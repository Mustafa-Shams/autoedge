// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import Badge from './Badge';
import IconButton from './IconButton';
import SlantButton from './SlantButton';
import { LogoMark } from './Logo';
import { Compare, Heart } from './icons';
import { cloudImage, cloudSrcSet } from './image';

const WIDTHS = [400, 600, 800, 1200];

/*
 * Shared car card (Home carousel and the Cars list).
 * Large photo on a dark studio gradient (mixed photo sources look consistent; no photo shows the shield), make as a
 * small label, model in serif, optional `meta` (e.g. rating), price, a small spec row, an optional status chip and the
 * slanted "View" button with optional `actions` beside it (e.g. "Buy now").
 * Out-of-stock cars are shaded and the CTA area is replaced by `footer` (e.g. "Request this car").
 * Optional compare and wishlist toggles sit on the photo. Cloudinary photos get a srcset (see image.js); `sizes`
 * describes the grid. `imagePriority` loads the photo eagerly (first visible row). `revealIndex` staggers the
 * mount animation (no animation with reduced motion). Router-agnostic: pass `linkAs={Link}` and `href`.
 * Text values arrive pre-formatted from the app.
 */
export default function CarCard({
  linkAs: LinkComp = 'a', href, imageUrl, make, model, year, priceLabel, specs = [], status, outOfStock = false,
  imagePriority = false, sizes = '(min-width: 1536px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
  onCompare, compareSelected = false, compareDisabled = false, onWishlist, wishlisted = false,
  meta, actions, footer, ctaLabel = 'View', revealIndex, state, className = '',
}) {
  const name = `${year} ${make} ${model}`;
  const linkProps = LinkComp === 'a' ? { href } : { to: href };
  const animated = revealIndex !== undefined;
  return (
    <article
      className={cx('ae-lift relative flex h-full flex-col overflow-hidden rounded-ae border border-line bg-surface text-ink shadow-ae-card',
        animated && 'ae-card-in', state === 'hover' && 'is-hover', className)}
      style={animated ? { '--ae-i': Math.min(revealIndex, 11) } : undefined}
    >
      <LinkComp {...linkProps} className="relative block overflow-hidden bg-gradient-to-b from-night-2 to-night" tabIndex={-1} aria-hidden="true">
        <div className="aspect-[4/3] w-full">
          {imageUrl ? (
            <img src={cloudImage(imageUrl, 800)} srcSet={cloudSrcSet(imageUrl, WIDTHS)} sizes={sizes} alt="" width="800" height="600"
              loading={imagePriority ? 'eager' : 'lazy'} decoding="async"
              className={cx('ae-zoom h-full w-full object-cover', outOfStock && 'grayscale')} />
          ) : (
            <div className="flex h-full w-full items-center justify-center opacity-30"><LogoMark height={72} /></div>
          )}
        </div>
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-night/60">
            <span className="ae-label text-white">Out of stock</span>
          </div>
        )}
      </LinkComp>

      {status && <span className="absolute left-3 top-3 rounded-ae-sm bg-surface"><Badge tone={status.tone}>{status.label}</Badge></span>}
      {(onCompare || onWishlist) && (
        <div className="absolute right-2 top-2 flex gap-1.5">
          {onWishlist && (
            <IconButton label={wishlisted ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`} tone="light" pressed={wishlisted}
              onClick={() => onWishlist()}>
              <Heart className={cx('h-5 w-5', wishlisted && 'fill-current text-accent')} />
            </IconButton>
          )}
          {onCompare && (
            <IconButton label={compareSelected ? `Remove ${name} from compare` : `Compare ${name}`} tone="light" pressed={compareSelected}
              disabled={compareDisabled && !compareSelected} title={compareDisabled && !compareSelected ? 'You can compare up to 3 cars' : undefined}
              onClick={() => onCompare()}>
              <Compare className={cx('h-5 w-5', compareSelected && 'text-accent')} />
            </IconButton>
          )}
        </div>
      )}

      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="ae-label text-ink-muted">{make}</p>
        <h3 className="ae-display text-[1.35rem] leading-tight">
          <LinkComp {...linkProps} className="hover:text-accent focus-visible:text-accent">{model} <span className="text-ink-muted">{year}</span></LinkComp>
        </h3>
        {meta}
        <p className="ae-tabular text-lg font-semibold">{priceLabel}</p>
        {specs.length > 0 && (
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-muted" aria-label="Key specs">
            {specs.map((spec) => <li key={spec} className="ae-tabular">{spec}</li>)}
          </ul>
        )}
        <div className="mt-auto pt-3">
          {outOfStock ? footer : (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <SlantButton as={LinkComp} {...linkProps} aria-label={`${ctaLabel} ${name}`}>{ctaLabel}</SlantButton>
              {actions}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
