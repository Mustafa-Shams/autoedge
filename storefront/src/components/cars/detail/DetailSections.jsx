import { Link } from 'react-router-dom';
import { Badge, CarCard, Icons, Input, LogoMark, Select, Skeleton, SlantButton, cx } from '../../../ui/kit';
import ReviewForm from '../../reviews/ReviewForm';
import { formatDisplayPrice, formatPrice } from '../../../utils/formatters';
import { formatLocalDate } from '../../../utils/localDates';
import { fullSpecs, keySpecs, stockStatus } from './specs';
import { TERM_OPTIONS } from '../../../utils/emi';

/* Car detail building blocks (Phase 5). Layout and styling only: every handler and value comes from CarDetailPage. */

export function RatingLine({ avg, count, href }) {
  if (!count) return <p className="text-sm text-ink-muted">No reviews yet</p>;
  const body = (
    <>
      <Icons.Star className="h-4 w-4 fill-current text-warning" />
      <span className="font-semibold text-ink">{avg.toFixed(1)}</span>
      <span>({count} review{count !== 1 ? 's' : ''})</span>
    </>
  );
  return href
    ? <a href={href} className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-ink-muted hover:text-accent">{body}</a>
    : <p className="flex items-center gap-1.5 text-sm text-ink-muted">{body}</p>;
}

/** Title, price, status, key specs, rating and the action stack (one split primary, the rest outline). */
export function ActionPanel({ vehicle, reviewStats, primary, secondary, toggles, tradeInHref, wishlistError }) {
  const status = stockStatus(vehicle.stock_quantity);
  const outOfStock = vehicle.stock_quantity === 0;
  return (
    <div className="space-y-6">
      <div>
        <p className="ae-label text-ink-muted">{vehicle.year} · {vehicle.condition_type}{vehicle.body_type ? ` · ${vehicle.body_type}` : ''}</p>
        <h1 className="ae-display ae-page-title mt-2 text-ink">{vehicle.make} {vehicle.model}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Badge tone={status.tone}>{status.label}</Badge>
          {outOfStock && vehicle.open_restock_requests > 0 && (
            <span className="text-sm text-ink-muted">
              {vehicle.open_restock_requests} {vehicle.open_restock_requests === 1 ? 'person' : 'people'} waiting
            </span>
          )}
        </div>
      </div>

      <p className="ae-tabular text-4xl font-semibold tracking-tight text-ink">{formatDisplayPrice(vehicle.price)}</p>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-line py-4 sm:grid-cols-3">
        {keySpecs(vehicle).map(([label, value]) => (
          <div key={label}>
            <dt className="ae-label text-ink-muted">{label}</dt>
            <dd className="ae-tabular mt-0.5 text-sm font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <RatingLine avg={reviewStats.avg_rating} count={reviewStats.total} href="#reviews" />

      <div className="space-y-3">
        <div>{primary}</div>
        <div className="flex flex-wrap gap-3">{secondary}</div>
        <div className="flex flex-wrap gap-3">{toggles}</div>
        {wishlistError && (
          <p role="alert" className="flex items-start gap-1.5 text-sm font-medium text-danger">
            <Icons.Alert className="mt-0.5 h-4 w-4 shrink-0" />{wishlistError}
          </p>
        )}
        <Link to={tradeInHref} className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold">
          Trade in your car towards this one
        </Link>
      </div>
    </div>
  );
}

/** Two-column specification table. */
export function SpecSection({ vehicle }) {
  const specs = fullSpecs(vehicle);
  return (
    <dl className="grid border-t border-line md:grid-cols-2 md:gap-x-10">
      {specs.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-4 border-b border-line py-3">
          <dt className="text-sm text-ink-muted">{label}</dt>
          <dd className="ae-tabular text-right text-sm font-medium text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** EMI block: same inputs, maths and links as before (utils/emi.js). */
export function EmiSection({ inputs, setInputs, result, fullHref, onAskFinance }) {
  const row = (label, value, strong) => (
    <div className={cx('flex items-baseline justify-between gap-4 py-2', strong && 'border-t border-line pt-3')}>
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className={cx('ae-tabular text-sm', strong ? 'font-semibold text-ink' : 'text-ink')}>{value}</dd>
    </div>
  );
  return (
    <div className="grid gap-8 rounded-ae border border-line p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="grid gap-5">
        <Input id="emi-down" type="number" min="0" max="100" label="Down payment (%)" value={inputs.downPaymentPct}
          onChange={(e) => setInputs((p) => ({ ...p, downPaymentPct: parseFloat(e.target.value) || 0 }))} />
        <Input id="emi-rate" type="number" min="0" max="30" step="0.1" label="Annual interest rate (%)" value={inputs.annualRate}
          onChange={(e) => setInputs((p) => ({ ...p, annualRate: parseFloat(e.target.value) || 0 }))} />
        <Select id="emi-term" label="Term" value={inputs.termMonths}
          onChange={(e) => setInputs((p) => ({ ...p, termMonths: parseInt(e.target.value, 10) }))}>
          {TERM_OPTIONS.map((t) => <option key={t} value={t}>{t} months ({t / 12} year{t > 12 ? 's' : ''})</option>)}
        </Select>
      </div>
      <div className="flex flex-col">
        <p className="ae-label text-ink-muted">Monthly EMI</p>
        <p className="ae-tabular mt-1 text-4xl font-semibold text-accent" aria-live="polite">{formatPrice(result.emi)}</p>
        <p className="mt-1 text-xs text-ink-muted">Estimates only. Demo project, no real financing.</p>
        <dl className="mt-4">
          {row('Down payment', formatPrice(result.downPayment))}
          {row('Loan amount', formatPrice(result.principal))}
          {row('Total interest', formatPrice(result.totalInterest))}
          {row('Total payable', formatPrice(result.totalPayable), true)}
        </dl>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <SlantButton onClick={onAskFinance}>Ask about finance</SlantButton>
          <Link to={fullHref} className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold">Open full EMI calculator</Link>
        </div>
      </div>
    </div>
  );
}

/** Reviews: summary, write-a-review (logged in) or log-in link, list and "Load more". Dates via utils/localDates (local time). */
export function ReviewsSection({ vehicleId, loggedIn, reviews, stats, total, onLoadMore, onRefresh }) {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div>
        <p className="ae-tabular text-5xl font-semibold text-ink">{stats.avg_rating.toFixed(1)}</p>
        <p className="mt-2 flex items-center gap-1" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
            <Icons.Star key={n} className={cx('h-5 w-5', n <= Math.round(stats.avg_rating) ? 'fill-current text-warning' : 'text-ink-muted')} />
          ))}
        </p>
        <p className="mt-2 text-sm text-ink-muted">
          <span className="sr-only">Rated {stats.avg_rating.toFixed(1)} out of 5 from </span>
          {stats.total} review{stats.total !== 1 ? 's' : ''}
        </p>
        <div className="mt-6">
          {loggedIn
            ? <ReviewForm vehicleId={vehicleId} onReviewSubmitted={onRefresh} />
            : <p className="text-sm text-ink-muted"><Link to={`/login?next=/cars/${vehicleId}`} className="ae-link font-semibold">Log in</Link> to write a review</p>}
        </div>
      </div>
      <div>
        {reviews.length === 0 ? (
          <p className="rounded-ae border border-dashed border-line px-6 py-10 text-center text-ink-muted">
            No reviews yet. Be the first to review this vehicle!
          </p>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {reviews.map((review) => (
              <li key={review.review_id} className="py-5">
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-night text-sm font-semibold text-white">
                    {review.customer_name?.[0]?.toUpperCase() || 'U'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                      {review.customer_name}
                      {review.is_verified && <Badge tone="success">Verified</Badge>}
                    </p>
                    <p className="flex items-center gap-2 text-xs text-ink-muted">
                      <span className="flex items-center gap-1"><Icons.Star className="h-3.5 w-3.5 fill-current text-warning" />
                        <span className="font-semibold text-ink">{review.rating}</span><span className="sr-only">out of 5</span></span>
                      <span><time dateTime={review.created_at}>{formatLocalDate(review.created_at)}</time></span>
                    </p>
                  </div>
                </div>
                {review.title && <h3 className="mt-3 text-sm font-semibold text-ink">{review.title}</h3>}
                {review.body && <p className="mt-1 text-sm leading-relaxed text-ink-muted">{review.body}</p>}
              </li>
            ))}
          </ul>
        )}
        {reviews.length > 0 && reviews.length < total && (
          <div className="mt-6"><SlantButton variant="outline" arrow={false} onClick={onLoadMore}>Load more reviews</SlantButton></div>
        )}
      </div>
    </div>
  );
}

/** Similar cars with the shared CarCard (data from the existing catalog query). */
export function SimilarCars({ cars, compareIds, onCompare }) {
  return (
    <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-label="Similar cars">
      {cars.map((v, i) => (
        <li key={v.vehicle_id}>
          <CarCard linkAs={Link} href={`/cars/${v.vehicle_id}`} imageUrl={v.main_image_url} revealIndex={i}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            make={v.make} model={v.model} year={v.year} priceLabel={formatDisplayPrice(v.price)}
            specs={[v.fuel_type, v.transmission, v.body_type].filter(Boolean)}
            status={stockStatus(v.stock_quantity)} outOfStock={v.stock_quantity === 0}
            onCompare={() => onCompare(v.vehicle_id)} compareSelected={compareIds.includes(v.vehicle_id)}
            compareDisabled={compareIds.length >= 3}
            footer={<SlantButton as={Link} to={`/cars/${v.vehicle_id}`} variant="outline" arrow={false}>View car</SlantButton>} />
        </li>
      ))}
    </ul>
  );
}

/** Loading layout: breadcrumb, gallery + thumbnails, panel, section. Same boxes as the final page. */
export function DetailSkeleton() {
  return (
    <div className="bg-paper" aria-busy="true" aria-label="Loading car">
      <div className="ae-container pb-16 pt-6">
        <Skeleton className="h-4 w-64" />
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div>
            <Skeleton aspect="16 / 9" className="rounded-ae" />
            <div className="mt-3 flex gap-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-video w-24 sm:w-28" />)}</div>
          </div>
          <div className="space-y-5">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-10 w-48" />
            <Skeleton lines={3} />
            <Skeleton className="h-12 w-56" />
            <div className="flex gap-3"><Skeleton className="h-11 w-36" /><Skeleton className="h-11 w-36" /></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Not found (404) or load error with Try again. Each has the page's single h1. */
export function DetailProblem({ notFound, onRetry }) {
  return (
    <div className="bg-paper">
      <div className="ae-container flex flex-col items-center py-24 text-center">
        {notFound
          ? <div className="opacity-25"><LogoMark height={96} /></div>
          : <Icons.Alert className="h-12 w-12 text-danger" />}
        <h1 className="ae-display ae-page-title mt-6 text-ink">{notFound ? 'Car not found' : 'Something went wrong'}</h1>
        <p className="mt-3 max-w-md text-ink-muted">
          {notFound
            ? 'This car may have been sold or removed from the showroom. Browse the cars we have in stock.'
            : 'The car details could not be loaded. Check your connection and try again.'}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          {notFound
            ? <SlantButton as={Link} to="/cars">Browse all cars</SlantButton>
            : (
              <>
                <SlantButton variant="outline" arrow={false} onClick={onRetry}><Icons.Refresh className="h-4 w-4" />Try again</SlantButton>
                <SlantButton as={Link} to="/cars" variant="ghost">Browse all cars</SlantButton>
              </>
            )}
        </div>
      </div>
    </div>
  );
}
