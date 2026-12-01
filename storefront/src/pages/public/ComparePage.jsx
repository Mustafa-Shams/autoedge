/**
 * ComparePage — side-by-side 2-3 vehicles, all specs.
 * Spec 11.2, 11.4 — IDs from query string, synced with localStorage compare.
 * Remove/Clear buttons update URL + localStorage + counter in Navbar.
 * Phase 7: page-title band, one column per car (photo, serif title, display price, rating, stock badge, Buy now /
 * restock link, remove), spec rows in the detail-page table style with rows that differ marked, labels sticky on the
 * left while the cars scroll sideways on small screens (with a hint). Same API call, URL and compare storage.
 */
import { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { compareVehicles } from '../../api/publicApi';
import useCompare from '../../hooks/useCompare';
import PageHeader from '../../components/layout/PageHeader';
import { stockStatus } from '../../components/cars/detail/specs';
import { formatDisplayPrice, formatNumber } from '../../utils/formatters';
import { Alert, Badge, CarImage, Icons, LogoMark, Reveal, Skeleton, SlantButton, cx } from '../../ui/kit';

const SPEC_ROWS = [
  { key: 'price', label: 'Price', format: (v) => formatDisplayPrice(v) },
  { key: 'year', label: 'Year' },
  { key: 'color', label: 'Colour' },
  { key: 'body_type', label: 'Body Type' },
  { key: 'condition_type', label: 'Condition' },
  { key: 'fuel_type', label: 'Fuel Type' },
  { key: 'transmission', label: 'Transmission' },
  { key: 'engine', label: 'Engine' },
  { key: 'horsepower', label: 'Horsepower', format: (v) => v ? `${v} hp` : '—' },
  { key: 'drivetrain', label: 'Drivetrain' },
  { key: 'seats', label: 'Seats' },
  { key: 'mileage_km', label: 'Mileage', format: (v) => v != null ? `${formatNumber(v)} km` : '—' },
  { key: 'stock_quantity', label: 'Units in stock' },
];

const display = (spec, v) => (spec.format ? spec.format(v[spec.key]) : (v[spec.key] ?? '—'));

function CarHead({ v, onRemove }) {
  const name = `${v.year} ${v.make} ${v.model}`;
  const status = stockStatus(v.stock_quantity);
  const rating = parseFloat(v.avg_rating) || 0;
  return (
    <div className="flex h-full flex-col">
      <Link to={`/cars/${v.vehicle_id}`} tabIndex={-1} aria-hidden="true" className="block">
        {/* Always show main_image_url as the compare card cover (Decision #23) */}
        <CarImage src={v.main_image_url} preset="card" sizes="(min-width: 1024px) 25vw, 60vw" markHeight={48}
          className="aspect-video w-full rounded-ae-sm" />
      </Link>
      <p className="ae-label mt-4 text-ink-muted">{v.make}</p>
      <h2 className="ae-display mt-1 line-clamp-2 min-h-[2.5em] text-xl uppercase leading-tight">
        <Link to={`/cars/${v.vehicle_id}`} className="hover:text-accent">{v.model} <span className="text-ink-muted">{v.year}</span></Link>
      </h2>
      <p className="ae-tabular mt-2 text-lg font-semibold">{formatDisplayPrice(v.price)}</p>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
        <Icons.Star className="h-4 w-4 fill-current text-warning" />
        <span className="font-semibold text-ink">{rating.toFixed(1)}</span> ({v.review_count})
      </p>
      <div className="mt-2"><Badge tone={status.tone}>{status.label}</Badge></div>
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-4">
        <Link className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold"
          to={v.stock_quantity > 0 ? `/account/checkout/${v.vehicle_id}` : `/cars/${v.vehicle_id}`}>
          {v.stock_quantity > 0 ? 'Buy now' : 'View restock options'}
        </Link>
        <button type="button" onClick={() => onRemove(v.vehicle_id)} aria-label={`Remove ${name} from the comparison`}
          className="ae-label inline-flex min-h-[44px] items-center gap-1.5 text-ink-muted hover:text-accent">
          <Icons.Close className="h-4 w-4" />Remove
        </button>
      </div>
    </div>
  );
}

export default function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { compareIds, clear, toggle } = useCompare();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState(null);
  const [scrollable, setScrollable] = useState(false);
  const scroller = useRef(null);

  // Get IDs from query string or from compare hook
  const idsParam = searchParams.get('ids');
  const ids = idsParam ? idsParam.split(',').map(Number).filter(Boolean) : compareIds;

  // Handle removing a vehicle
  const handleRemove = (vehicleId) => {
    // Remove from localStorage
    if (compareIds.includes(vehicleId)) toggle(vehicleId);
    // Update URL
    const remaining = ids.filter((id) => id !== vehicleId);
    if (remaining.length) {
      setSearchParams({ ids: remaining.join(',') });
    } else {
      // Less than 2 — clear URL params
      setSearchParams({});
    }
  };

  // Handle clearing all
  const handleClear = () => {
    clear();
    setSearchParams({});
  };

  useEffect(() => {
    let active = true;
    if (ids.length < 2) {
      setError(null);
      setLoading(false);
      setVehicles([]);
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await compareVehicles(ids.join(','));
        if (active) setVehicles(res.data);
      } catch (err) {
        if (active) setError(err.response?.data?.detail || 'Failed to load comparison');
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchData();
    return () => { active = false; };
  }, [ids.join(','), retry]); // eslint-disable-line react-hooks/exhaustive-deps

  // Show the "scroll sideways" hint only when the table is wider than the screen.
  useEffect(() => {
    const node = scroller.current;
    if (!node) return undefined;
    const measure = () => setScrollable(node.scrollWidth > node.clientWidth + 2);
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(node);
    return () => observer?.disconnect();
  }, [vehicles.length, loading]);

  const count = vehicles.length;
  const subtitle = ids.length >= 2
    ? `Side-by-side comparison of ${ids.length} selected cars. Rows where the cars differ are marked.`
    : 'Side-by-side comparison of selected vehicles';

  return (
    <div className="bg-paper text-ink">
      <PageHeader crumbs={[{ label: 'Cars', to: '/cars' }, { label: 'Compare' }]} eyebrow="Compare" title="Compare cars"
        subtitle={subtitle}
        actions={ids.length > 0 && (
          <SlantButton variant="outline" arrow={false} onClick={handleClear}><Icons.Close className="h-4 w-4" />Clear selection</SlantButton>
        )} />

      <div className="ae-container pb-20 pt-8">
        {error && (
          <Alert tone="error" className="mb-6"
            actions={<button type="button" className="ae-link font-semibold" onClick={() => setRetry((n) => n + 1)}>Retry</button>}>
            {error}
          </Alert>
        )}

        {ids.length < 2 ? (
          <Reveal className="flex flex-col items-center px-4 py-16 text-center">
            <div className="opacity-25"><LogoMark height={88} /></div>
            <h2 className="ae-display mt-6 text-2xl uppercase">
              {ids.length === 1 ? 'Pick one more car to compare' : 'Pick 2 or 3 cars to compare'}
            </h2>
            <p className="mt-3 max-w-md text-ink-muted">
              {ids.length === 1
                ? 'One car is selected. Choose another with the compare button on any car card; you can compare up to 3.'
                : 'Go to the inventory page and select 2–3 cars using the compare checkbox on each card.'}
            </p>
            <SlantButton as={Link} to="/cars" className="mt-8">Browse cars</SlantButton>
          </Reveal>
        ) : loading ? (
          <div className="grid gap-6 sm:grid-cols-3" aria-busy="true" aria-label="Loading comparison">
            {ids.map((id) => <div key={id} className="space-y-3"><Skeleton aspect="16 / 9" /><Skeleton lines={3} /></div>)}
          </div>
        ) : count > 0 && (
          <>
            {scrollable && (
              <p className="mb-3 flex items-center gap-2 text-sm text-ink-muted" aria-hidden="true">
                <Icons.ChevronRight className="h-4 w-4" />Scroll sideways to see every car
              </p>
            )}
            {/* Phones: each car column is (screen − labels) wide and snaps in beside the sticky labels, so a car is never
                hidden under them. From 640px all columns share the width equally (table-fixed), so photos, names,
                prices and rows line up. */}
            <div ref={scroller} className="snap-x snap-mandatory scroll-pl-28 overflow-x-auto sm:scroll-pl-44" tabIndex={scrollable ? 0 : undefined}
              role={scrollable ? 'region' : undefined} aria-label={scrollable ? 'Comparison table, scrolls sideways' : undefined}>
              <table className="ae-compare-table table-fixed border-collapse text-left" style={{ '--cars': count }}>
                <caption className="sr-only">Comparison of {vehicles.map((v) => `${v.year} ${v.make} ${v.model}`).join(', ')}</caption>
                <thead>
                  <tr>
                    <td className="sticky left-0 z-10 w-28 bg-paper sm:w-44" />
                    {vehicles.map((v) => (
                      <th key={v.vehicle_id} scope="col" className="snap-start px-3 pb-6 align-top font-normal">
                        <CarHead v={v} onRemove={handleRemove} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SPEC_ROWS.map((spec) => {
                    const values = vehicles.map((v) => String(display(spec, v)));
                    const differs = new Set(values).size > 1;
                    return (
                      <tr key={spec.key} className={cx('border-t border-line', differs && 'bg-accent/[0.04]')}>
                        <th scope="row" className={cx('sticky left-0 z-10 py-3 pr-4 text-sm font-normal text-ink-muted', differs ? 'bg-[color-mix(in_srgb,var(--ae-accent)_4%,var(--ae-paper))]' : 'bg-paper')}>
                          <span className="flex flex-col items-start gap-1 break-words sm:flex-row sm:items-center sm:gap-2">
                            {spec.label}
                            {differs && <span className="ae-label rounded-ae-sm bg-accent px-1.5 text-[10px] text-white">Differs</span>}
                          </span>
                        </th>
                        {vehicles.map((v, i) => (
                          <td key={v.vehicle_id} className="ae-tabular px-3 py-3 text-sm font-medium text-ink">{values[i]}</td>
                        ))}
                      </tr>
                    );
                  })}
                  {/* Description row */}
                  <tr className="border-y border-line">
                    <th scope="row" className="sticky left-0 z-10 bg-paper py-3 pr-4 align-top text-sm font-normal text-ink-muted">Description</th>
                    {vehicles.map((v) => (
                      <td key={v.vehicle_id} className="px-3 py-3 align-top text-sm leading-relaxed text-ink-muted">
                        {v.description ? (v.description.length > 200 ? v.description.slice(0, 200) + '…' : v.description) : '—'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
