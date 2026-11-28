// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import Badge from './Badge';
import IconButton from './IconButton';
import SlantButton from './SlantButton';
import { LogoMark } from './Logo';
import { Compare } from './icons';

/*
 * Shared car card (Home carousel now, Cars list in Phase 4).
 * Large photo on a dark studio gradient (mixed photo sources look consistent; no photo shows the shield), make as a
 * small label, model in serif, price, a small spec row, an optional status chip and the slanted "View" button.
 * Out-of-stock cars are shaded and the CTA area is replaced by `footer` (e.g. "Request this car").
 * Router-agnostic: pass `linkAs={Link}` and `href`. Text values arrive pre-formatted from the app.
 */
export default function CarCard({
  linkAs: LinkComp = 'a', href, imageUrl, make, model, year, priceLabel, specs = [], status, outOfStock = false,
  imagePriority = false, onCompare, compareSelected = false, compareDisabled = false, footer, ctaLabel = 'View',
  state, className = '',
}) {
  const name = `${year} ${make} ${model}`;
  const linkProps = LinkComp === 'a' ? { href } : { to: href };
  return (
    <article className={cx('ae-lift relative flex h-full flex-col overflow-hidden rounded-ae border border-line bg-surface text-ink shadow-ae-card',
      state === 'hover' && 'is-hover', className)}>
      <LinkComp {...linkProps} className="relative block overflow-hidden bg-gradient-to-b from-night-2 to-night" tabIndex={-1} aria-hidden="true">
        <div className="aspect-[4/3] w-full">
          {imageUrl ? (
            <img src={imageUrl} alt="" width="800" height="600" loading={imagePriority ? 'eager' : 'lazy'}
              decoding="async" className={cx('ae-zoom h-full w-full object-cover', outOfStock && 'grayscale')} />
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
      {onCompare && (
        <IconButton label={compareSelected ? `Remove ${name} from compare` : `Compare ${name}`} tone="light" pressed={compareSelected}
          disabled={compareDisabled && !compareSelected} onClick={() => onCompare()}
          className="absolute right-2 top-2">
          <Compare className={cx('h-5 w-5', compareSelected && 'text-accent')} />
        </IconButton>
      )}

      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="ae-label text-ink-muted">{make}</p>
        <h3 className="ae-display text-[1.35rem] leading-tight">
          <LinkComp {...linkProps} className="hover:text-accent focus-visible:text-accent">{model} <span className="text-ink-muted">{year}</span></LinkComp>
        </h3>
        <p className="ae-tabular text-lg font-semibold">{priceLabel}</p>
        {specs.length > 0 && (
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-muted" aria-label="Key specs">
            {specs.map((spec) => <li key={spec} className="ae-tabular">{spec}</li>)}
          </ul>
        )}
        <div className="mt-auto pt-3">
          {outOfStock ? footer : (
            <SlantButton as={LinkComp} {...linkProps} aria-label={`${ctaLabel} ${name}`}>{ctaLabel}</SlantButton>
          )}
        </div>
      </div>
    </article>
  );
}
