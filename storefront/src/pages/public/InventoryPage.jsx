/**
 * InventoryPage — full vehicle catalog with filters, sort, pagination, compare (spec 10.1, 11.2, 11.4).
 * Phase 4 restyle: page-title band with breadcrumb and live count, sticky filter bar / mobile drawer with chips,
 * shared kit CarCard grid with skeletons, empty and error states, slanted pagination. Data, URL parameters,
 * debounce, wishlist/compare/restock behaviour and scroll restore are unchanged.
 */
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { getVehicles, getVehicleFilters } from '../../api/publicApi';
import { requestRestock, getWishlist, addToWishlist, removeFromWishlist } from '../../api/storeApi';
import { useQuery } from '@tanstack/react-query';
import CarGrid, { CarGridEmpty, CarGridSkeleton } from '../../components/cars/CarGrid';
import FilterBar from '../../components/cars/FilterBar';
import { EMPTY_FILTERS, activeFilterKeys } from '../../components/cars/filters';
import CompareBar from '../../components/cars/CompareBar';
import useCompare from '../../hooks/useCompare';
import useDebounce from '../../hooks/useDebounce';
import useAuth from '../../hooks/useAuth';
import { errorMessage } from '../../utils/errors';
import { Icons, SectionTitle, SlantButton, usePrefersReducedMotion } from '../../ui/kit';

const PAGE_SIZE = 12;

/** Same page window as before: up to 7 numbers around the current page. */
function pageWindow(page, totalPages) {
  return Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
    if (totalPages <= 7 || page <= 4) return i + 1;
    if (page >= totalPages - 3) return totalPages - 6 + i;
    return page - 3 + i;
  });
}

function CatalogPagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-14 flex flex-wrap items-center justify-center gap-3">
      <SlantButton variant="outline" icon={<Icons.ChevronLeft className="h-5 w-5" />} label="Previous page"
        disabled={page <= 1} onClick={() => onChange(page - 1)} />
      <ul className="flex items-center gap-1">
        {pageWindow(page, totalPages).map((n) => (
          <li key={n}>
            <button type="button" onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined}
              aria-label={`Page ${n}`}
              className={`ae-tabular inline-flex h-11 w-11 items-center justify-center rounded-ae-sm text-sm font-semibold transition-colors ${
                n === page ? 'bg-accent text-white' : 'text-ink hover:bg-ink/5'}`}>
              {n}
            </button>
          </li>
        ))}
      </ul>
      <SlantButton variant="outline" icon={<Icons.ChevronRight className="h-5 w-5" />} label="Next page"
        disabled={page >= totalPages} onClick={() => onChange(page + 1)} />
    </nav>
  );
}

export default function InventoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();
  const resultsRef = useRef(null);
  const { compareIds, toggle: toggleCompare } = useCompare();
  const { loggedIn, customer } = useAuth();
  const wishlist = useQuery({ queryKey: ['catalog-wishlist', customer?.customer_id], enabled: loggedIn,
    queryFn: async () => (await getWishlist()).data.map(item => item.vehicle_id) });
  const [actionError, setActionError] = useState('');
  const [retry, setRetry] = useState(0);

  // Initialize filters from URL params
  const filters = useMemo(() => ({
    q: searchParams.get('q') || '',
    make: searchParams.get('make') || '',
    body_type: searchParams.get('body_type') || '',
    fuel_type: searchParams.get('fuel_type') || '',
    condition_type: searchParams.get('condition_type') || '',
    year_min: searchParams.get('year_min') || '',
    year_max: searchParams.get('year_max') || '',
    price_min: searchParams.get('price_min') || '',
    price_max: searchParams.get('price_max') || '',
    in_stock_only: searchParams.get('in_stock_only') === 'true',
    sort: searchParams.get('sort') || 'newest',
    page: Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1),
  }), [searchParams]);

  const [filterOptions, setFilterOptions] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [restockRequestedIds, setRestockRequestedIds] = useState([]);

  // Debounce the search query
  const debouncedQ = useDebounce(filters.q, 400);

  // Sync filters to URL
  const setFilters = useCallback((update) => {
    const next = typeof update === 'function' ? update(filters) : update;
    const params = new URLSearchParams();
    Object.entries(next).forEach(([key, val]) => {
      if (val !== '' && val !== false && val !== 0 && key !== 'page') {
        params.set(key, String(val));
      }
    });
    if (next.page > 1) params.set('page', String(next.page));
    setSearchParams(params, { replace: true });
  }, [filters, setSearchParams]);

  // Fetch filter options
  useEffect(() => {
    getVehicleFilters()
      .then((res) => setFilterOptions(res.data))
      .catch(() => {});
  }, []);

  // Fetch vehicles
  useEffect(() => {
    let active = true;
    const fetchVehicles = async () => {
      try {
        setLoading(true);
        setError(null);
        const params = {};
        if (debouncedQ) params.q = debouncedQ;
        if (filters.make) params.make = filters.make;
        if (filters.body_type) params.body_type = filters.body_type;
        if (filters.fuel_type) params.fuel_type = filters.fuel_type;
        if (filters.condition_type) params.condition_type = filters.condition_type;
        if (filters.year_min) params.year_min = filters.year_min;
        if (filters.year_max) params.year_max = filters.year_max;
        if (filters.price_min) params.price_min = filters.price_min;
        if (filters.price_max) params.price_max = filters.price_max;
        if (filters.in_stock_only) params.in_stock_only = true;
        params.sort = filters.sort;
        params.page = filters.page;
        params.page_size = PAGE_SIZE;

        const res = await getVehicles(params);
        if (!active) return;
        setVehicles(res.data.items);
        setTotal(res.data.total);
      } catch {
        if (active) setError('The cars could not be loaded. Check your connection and try again.');
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchVehicles();
    return () => { active = false; };
  }, [debouncedQ, filters.make, filters.body_type, filters.fuel_type, filters.condition_type,
      filters.year_min, filters.year_max, filters.price_min, filters.price_max,
      filters.in_stock_only, filters.sort, filters.page, retry]);

  useEffect(() => {
    if (loading || error) return;
    const key = 'catalog-scroll:' + location.search;
    const saved = sessionStorage.getItem(key);
    if (saved !== null) {
      window.scrollTo(0, Number(saved));
      sessionStorage.removeItem(key);
    }
  }, [loading, error]);

  function resumeCatalog() {
    sessionStorage.setItem('catalog-scroll:' + location.search, String(window.scrollY));
    return '/login?next=' + encodeURIComponent(location.pathname + location.search);
  }

  async function toggleWishlist(id) {
    if (!loggedIn) return navigate(resumeCatalog());
    setActionError('');
    try {
      if (wishlist.data?.includes(id)) await removeFromWishlist(id);
      else await addToWishlist(id);
      await wishlist.refetch();
    } catch (err) { setActionError(errorMessage(err, 'Your wishlist could not be updated. Try again.')); }
  }

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const hasFilters = activeFilterKeys(filters).length > 0;

  const handleRequestRestock = useCallback(async (vehicleId) => {
    if (!loggedIn) {
      navigate(resumeCatalog());
      return;
    }
    try {
      await requestRestock({ vehicle_id: vehicleId });
      setRestockRequestedIds((prev) => [...prev, vehicleId]);
    } catch (err) {
      if (err.response?.status === 409) {
        setRestockRequestedIds((prev) => [...prev, vehicleId]);
      } else setActionError('The restock request could not be saved. Try again.');
    }
  }, [loggedIn, navigate]);

  const handleFiltersChange = useCallback((newFilters) => {
    setFilters(newFilters);
  }, [setFilters]);

  // Page change: go to the top of the results (below the sticky bars) and move focus there for keyboard users.
  const changePage = useCallback((page) => {
    setFilters((f) => ({ ...f, page }));
    const node = resultsRef.current;
    const bar = document.getElementById('catalog-filters');
    if (!node || !bar) return;
    // Bring the filter bar to just under the sticky header (64px): bar, chips and the first row of results in view.
    // Measure from the title band above the bar (a stuck sticky bar reports its stuck position, not its place).
    const anchor = bar.previousElementSibling || bar;
    const top = Math.max(0, anchor.getBoundingClientRect().bottom + window.scrollY - 64);
    if (window.scrollY > top) window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
    node.focus({ preventScroll: true });
  }, [setFilters, reducedMotion]);

  const countText = loading
    ? 'Loading cars…'
    : error ? 'The car list is unavailable right now.'
    : `${total} ${total === 1 ? 'car' : 'cars'}${hasFilters ? ' match your filters' : ' in the showroom'}`
      + (totalPages > 1 ? ` · page ${filters.page} of ${totalPages}` : '');

  return (
    <div className="bg-paper text-ink" onClickCapture={e => {
      if (!e.target.closest('a[href]')) return;
      // One saved list position at a time (the car detail page reads it for "Back to results").
      Object.keys(sessionStorage).filter((k) => k.startsWith('catalog-scroll:')).forEach((k) => sessionStorage.removeItem(k));
      sessionStorage.setItem('catalog-scroll:' + location.search, String(window.scrollY));
    }}>
      {/* Page title band */}
      <section className="border-b border-line bg-paper">
        <div className="ae-container pb-8 pt-6 sm:pb-10 sm:pt-8">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-ink-muted">
              <li><Link to="/" className="inline-flex min-h-[44px] items-center hover:text-accent">Home</Link></li>
              <li aria-hidden="true"><Icons.ChevronRight className="h-3.5 w-3.5" /></li>
              <li aria-current="page" className="text-ink">Cars</li>
            </ol>
          </nav>
          <SectionTitle level={1} size="page" eyebrow="AutoEdge showroom" className="mt-2">Cars in stock</SectionTitle>
          <p className="mt-3 text-ink-muted" aria-live="polite">{countText}</p>
        </div>
      </section>

      <FilterBar filters={filters} filterOptions={filterOptions} onFiltersChange={handleFiltersChange} />

      <section ref={resultsRef} tabIndex={-1} aria-label="Results" aria-busy={loading || undefined}
        className="ae-container pb-20 pt-6 outline-none">
        {actionError && (
          <p role="alert" className="mb-6 flex items-start gap-2 text-sm font-medium text-danger">
            <Icons.Alert className="mt-0.5 h-4 w-4 shrink-0" />{actionError}
          </p>
        )}

        {error ? (
          <div role="alert" className="flex flex-col items-center gap-5 rounded-ae border border-line px-6 py-14 text-center">
            <Icons.Alert className="h-10 w-10 text-danger" />
            <div>
              <h2 className="ae-display text-2xl">Something went wrong</h2>
              <p className="mt-2 text-ink-muted">{error}</p>
            </div>
            <SlantButton variant="outline" arrow={false} onClick={() => setRetry(n => n + 1)}>
              <Icons.Refresh className="h-4 w-4" />Try again
            </SlantButton>
          </div>
        ) : loading ? (
          <CarGridSkeleton />
        ) : vehicles.length === 0 ? (
          <CarGridEmpty hasFilters={hasFilters} onClear={() => handleFiltersChange({ ...EMPTY_FILTERS })} />
        ) : (
          <CarGrid
            vehicles={vehicles}
            wishlistedIds={wishlist.data || []}
            onToggleWishlist={toggleWishlist}
            compareIds={compareIds}
            onToggleCompare={toggleCompare}
            restockRequestedIds={restockRequestedIds}
            onRequestRestock={handleRequestRestock}
            loggedIn={loggedIn}
          />
        )}

        {!error && <CatalogPagination page={filters.page} totalPages={totalPages} onChange={changePage} />}
      </section>

      {/* Compare bar */}
      <CompareBar />
    </div>
  );
}
