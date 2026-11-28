import { Link } from 'react-router-dom';
import { CarCard, Icons, LogoMark, SkeletonCard, SlantButton } from '../../ui/kit';
import { formatDisplayPrice } from '../../utils/formatters';

/**
 * CarGrid — Cars list grid built on the shared kit CarCard (Phase 4). 1 column on phones, 2 from 640px, 3 from 1024px,
 * 4 from 1536px. The first row loads eagerly; cards stagger in once per result set (they mount fresh after each load),
 * never on re-render (wishlist/compare toggles keep the same elements). Stock rules (spec 11.4): 1–3 shows "Only N left";
 * 0 is shaded "Out of stock" with "Request this car" (never "Booked").
 */
const GRID = 'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4';
const SIZES = '(min-width: 1536px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw';
const FIRST_ROW = 4; // widest grid has 4 columns

function stockStatus(stock) {
  if (stock === 0) return { label: 'Out of stock', tone: 'neutral' };
  if (stock <= 3) return { label: `Only ${stock} left`, tone: 'warning' };
  return { label: 'In stock', tone: 'success' };
}

function Rating({ value, count }) {
  const n = parseFloat(value) || 0;
  if (!count) return <p className="text-xs text-ink-muted">No reviews yet</p>;
  return (
    <p className="flex items-center gap-1.5 text-xs text-ink-muted">
      <Icons.Star className="h-4 w-4 fill-current text-warning" />
      <span className="font-semibold text-ink">{n.toFixed(1)}</span>
      <span>({count} {count === 1 ? 'review' : 'reviews'})</span>
      <span className="sr-only">Rated {n.toFixed(1)} out of 5</span>
    </p>
  );
}

export function CarGridSkeleton({ count = 8 }) {
  return (
    <div className={GRID} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <SkeletonCard key={i} />)}
    </div>
  );
}

export function CarGridEmpty({ hasFilters, onClear }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div className="opacity-25"><LogoMark height={88} /></div>
      <h2 className="ae-display mt-6 text-2xl">{hasFilters ? 'No cars match these filters' : 'No cars in the showroom yet'}</h2>
      <p className="mt-2 max-w-md text-ink-muted">
        {hasFilters ? 'Try removing a filter or widening the price or year range.' : 'New arrivals are added regularly. Check back soon.'}
      </p>
      {hasFilters && <SlantButton onClick={onClear} className="mt-8">Clear filters</SlantButton>}
    </div>
  );
}

export default function CarGrid({
  vehicles = [],
  wishlistedIds = [],
  onToggleWishlist,
  compareIds = [],
  onToggleCompare,
  restockRequestedIds = [],
  onRequestRestock,
  loggedIn = false,
}) {
  return (
    <ul className={GRID} aria-label="Cars">
      {vehicles.map((v, i) => {
        const id = v.vehicle_id;
        const name = `${v.year} ${v.make} ${v.model}`;
        const requested = restockRequestedIds.includes(id);
        return (
          <li key={id}>
            <CarCard
              linkAs={Link}
              href={`/cars/${id}`}
              imageUrl={v.main_image_url}
              imagePriority={i < FIRST_ROW}
              sizes={SIZES}
              revealIndex={i}
              make={v.make}
              model={v.model}
              year={v.year}
              priceLabel={formatDisplayPrice(v.price)}
              meta={<Rating value={v.avg_rating} count={v.review_count} />}
              specs={[v.fuel_type, v.transmission, v.body_type].filter(Boolean)}
              status={stockStatus(v.stock_quantity)}
              outOfStock={v.stock_quantity === 0}
              onWishlist={onToggleWishlist ? () => onToggleWishlist(id) : undefined}
              wishlisted={wishlistedIds.includes(id)}
              onCompare={onToggleCompare ? () => onToggleCompare(id) : undefined}
              compareSelected={compareIds.includes(id)}
              compareDisabled={compareIds.length >= 3}
              actions={(
                <Link to={`/account/checkout/${id}`} aria-label={`Buy now: ${name}`}
                  className="ae-label ae-link inline-flex min-h-[44px] items-center">Buy now</Link>
              )}
              footer={requested ? (
                <p className="flex min-h-[44px] flex-wrap items-center gap-1.5 text-sm font-medium text-success">
                  <Icons.Check className="h-4 w-4" />Requested
                  {v.open_restock_requests > 0 && (
                    <span className="font-normal text-ink-muted">
                      · {v.open_restock_requests} {v.open_restock_requests === 1 ? 'person' : 'people'} waiting
                    </span>
                  )}
                </p>
              ) : (
                <SlantButton variant="outline" arrow={false} onClick={() => onRequestRestock?.(id)} aria-label={`${loggedIn ? 'Request this car' : 'Log in to request'}: ${name}`}>
                  {loggedIn ? 'Request this car' : 'Log in to request'}
                </SlantButton>
              )}
            />
          </li>
        );
      })}
    </ul>
  );
}
