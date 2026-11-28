/**
 * HomePage — Phase 3 rebuild. Sections: hero slider, body-type tiles, newest cars carousel, "Why AutoEdge",
 * services, visit us, closing CTA band. Data comes only from endpoints the storefront already calls:
 * the public catalog (newest first) and the public service types. No new endpoints.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getServiceTypes, getVehicles } from '../../api/publicApi';
import { requestRestock } from '../../api/storeApi';
import CompareBar from '../../components/cars/CompareBar';
import HeroSlider, { HeroSkeleton } from '../../components/home/HeroSlider';
import useCompare from '../../hooks/useCompare';
import useAuth from '../../hooks/useAuth';
import { SHOWROOM } from '../../config/showroom';
import { formatPrice } from '../../utils/formatters';
import { CarCard, Carousel, cloudImage, cloudSrcSet, Icons, LogoMark, Reveal, SectionTitle, SkeletonCard, SlantButton } from '../../ui/kit';

const LIST_SIZE = 50; // the catalog's maximum page size; covers the whole demo showroom

const carName = (v) => `${v.year} ${v.make} ${v.model}`;
const mileage = (km) => `${Number(km || 0).toLocaleString('en-US')} km`;

function stockStatus(v) {
  if (v.stock_quantity === 0) return { label: 'Out of stock', tone: 'neutral' };
  if (v.stock_quantity <= 3) return { label: `Only ${v.stock_quantity} left`, tone: 'warning' };
  return { label: 'In stock', tone: 'success' };
}

/* ── 2. Photo tiles ─────────────────────────────────────────────────────── */
function PhotoTiles({ vehicles, complete }) {
  const tiles = useMemo(() => {
    const groups = new Map();
    for (const v of vehicles) {
      if (!v.body_type) continue;
      const g = groups.get(v.body_type) || { name: v.body_type, count: 0, image: null };
      g.count += 1;
      if (!g.image && v.main_image_url) g.image = { src: v.main_image_url, alt: carName(v) };
      groups.set(v.body_type, g);
    }
    return [...groups.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 4);
  }, [vehicles]);
  if (tiles.length === 0) return null;
  return (
    <section aria-labelledby="tiles-title" className="ae-section bg-paper">
      <div className="ae-container">
        <Reveal><SectionTitle eyebrow="Browse by body type" number="01"><span id="tiles-title">Find your shape</span></SectionTitle></Reveal>
        <div className={`mt-10 grid gap-3 sm:grid-cols-2 ${tiles.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          {tiles.map((tile, i) => (
            <Reveal key={tile.name} delay={i * 60}>
              <Link to={`/cars?body_type=${encodeURIComponent(tile.name)}`} className="ae-tile aspect-[4/5] bg-gradient-to-b from-night-2 to-night sm:aspect-[3/4]">
                {tile.image
                  ? <img src={cloudImage(tile.image.src, 800)} srcSet={cloudSrcSet(tile.image.src, [400, 600, 800, 1200])}
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" alt="" loading="lazy" decoding="async" width="600" height="800" className="ae-tile-img absolute inset-0 h-full w-full object-cover" />
                  : <span className="ae-hatch absolute inset-0" aria-hidden="true" />}
                <span className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/30 to-transparent" aria-hidden="true" />
                <span className="ae-tile-label absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                  <span>
                    <span className="ae-display block text-2xl">{tile.name}</span>
                    {complete && <span className="ae-label mt-1 block text-white/85">{tile.count} {tile.count === 1 ? 'car' : 'cars'}</span>}
                  </span>
                  <Icons.ChevronRight className="ae-tile-arrow h-6 w-6 shrink-0" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── 3. Newest cars ─────────────────────────────────────────────────────── */
function NewestCars({ vehicles, loading, failed }) {
  const { compareIds, toggle: toggleCompare } = useCompare();
  const { loggedIn } = useAuth();
  const navigate = useNavigate();
  const [requested, setRequested] = useState([]);

  const requestCar = useCallback(async (vehicleId) => {
    if (!loggedIn) {
      navigate('/login?next=' + encodeURIComponent(`/cars/${vehicleId}`));
      return;
    }
    try {
      await requestRestock({ vehicle_id: vehicleId });
      setRequested((prev) => [...prev, vehicleId]);
    } catch (err) {
      if (err.response?.status === 409) setRequested((prev) => [...prev, vehicleId]);
    }
  }, [loggedIn, navigate]);

  const newest = vehicles.slice(0, 10);
  return (
    <section aria-labelledby="newest-title" className="ae-section border-t border-line bg-paper">
      <div className="ae-container">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Reveal><SectionTitle eyebrow="Showroom" number="02"><span id="newest-title">Newest cars</span></SectionTitle></Reveal>
          <SlantButton as={Link} to="/cars" variant="outline">All cars</SlantButton>
        </div>
        <div className="mt-10">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading newest cars">
              {[0, 1, 2].map((i) => <SkeletonCard key={i} className={i === 1 ? 'hidden sm:flex' : i === 2 ? 'hidden lg:flex' : ''} />)}
            </div>
          ) : newest.length === 0 ? (
            <div className="rounded-ae border border-line bg-surface p-10 text-center">
              <p className="ae-display text-2xl">{failed ? 'Cars could not be loaded' : 'No cars to show yet'}</p>
              <p className="mt-2 text-sm text-ink-muted">{failed ? 'Please try again in a moment.' : 'New arrivals will appear here.'}</p>
              <SlantButton as={Link} to="/cars" variant="outline" className="mt-6">Go to cars</SlantButton>
            </div>
          ) : (
            <Carousel label="Newest cars" itemClassName="w-[85%] sm:w-1/2 lg:w-1/3 xl:w-1/4">
              {newest.map((v, i) => {
                const selected = compareIds.includes(v.vehicle_id);
                const outOfStock = v.stock_quantity === 0;
                const wasRequested = requested.includes(v.vehicle_id);
                return (
                  <CarCard
                    key={v.vehicle_id}
                    linkAs={Link}
                    href={`/cars/${v.vehicle_id}`}
                    imageUrl={v.main_image_url}
                    imagePriority={i === 0}
                    sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 85vw"
                    make={v.make}
                    model={v.model}
                    year={v.year}
                    priceLabel={formatPrice(v.price, false)}
                    specs={[String(v.year), mileage(v.mileage_km), v.fuel_type].filter(Boolean)}
                    status={stockStatus(v)}
                    outOfStock={outOfStock}
                    onCompare={() => toggleCompare(v.vehicle_id)}
                    compareSelected={selected}
                    compareDisabled={compareIds.length >= 3}
                    footer={wasRequested ? (
                      <p className="flex items-center gap-1.5 text-sm font-medium text-success">
                        <Icons.Check className="h-4 w-4" />Requested
                        {v.open_restock_requests > 0 && <span className="font-normal text-ink-muted">· {v.open_restock_requests} waiting</span>}
                      </p>
                    ) : (
                      <SlantButton variant="outline" onClick={() => requestCar(v.vehicle_id)} arrow={false}
                        aria-label={`Request ${carName(v)}`}>Request this car</SlantButton>
                    )}
                  />
                );
              })}
            </Carousel>
          )}
        </div>
      </div>
    </section>
  );
}

/* ── 4. Why AutoEdge ────────────────────────────────────────────────────── */
const POINTS = [
  { icon: Icons.Key, title: 'Reserve online', text: 'Hold a car with a refundable deposit and complete the purchase when you are ready.' },
  { icon: Icons.Wallet, title: 'Simulated payments', text: 'Every account has a demo wallet, so you can try the whole journey with no real money.' },
  { icon: Icons.Calculator, title: 'EMI calculator', text: 'Estimate monthly payments for any car before you reserve it.' },
  { icon: Icons.Wrench, title: 'Service booking', text: 'Book workshop appointments for the cars in your garage.' },
];
const CHECKER = ['bg-stripe', 'bg-surface', 'bg-accent', 'bg-night', 'bg-line', 'bg-night-2', 'bg-surface', 'bg-stripe', 'bg-accent', 'bg-line', 'bg-night', 'bg-surface', 'bg-night-2', 'bg-accent', 'bg-surface', 'bg-stripe'];

function WhyAutoEdge() {
  return (
    <section aria-labelledby="why-title" className="ae-section border-t border-line bg-paper">
      <div className="ae-container grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <Reveal><SectionTitle eyebrow="Why AutoEdge" number="03"><span id="why-title">A showroom that works online</span></SectionTitle></Reveal>
          <ul className="mt-10 grid gap-8 sm:grid-cols-2">
            {POINTS.map(({ icon: Icon, title, text }, i) => (
              <Reveal as="li" key={title} delay={i * 60} className="flex gap-4">
                <span className="inline-flex h-11 w-11 shrink-0 skew-x-[-12deg] items-center justify-center bg-night text-white">
                  <Icon className="h-5 w-5 skew-x-[12deg]" />
                </span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="mt-1 block text-sm text-ink-muted">{text}</span>
                </span>
              </Reveal>
            ))}
          </ul>
        </div>
        <Reveal className="relative mx-auto w-full max-w-md lg:max-w-none" aria-hidden="true">
          <div className="grid aspect-square grid-cols-4 gap-1.5">
            {CHECKER.map((c, i) => <span key={i} className={`${c} ${c === 'bg-surface' ? 'ring-1 ring-inset ring-line' : ''}`} />)}
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="bg-surface p-6 shadow-ae-lift"><LogoMark height={150} /></span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ── 5. Services ────────────────────────────────────────────────────────── */
function Services({ services }) {
  if (!services.length) return null;
  return (
    <section aria-labelledby="services-title" className="ae-section border-t border-line bg-paper">
      <div className="ae-container">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Reveal><SectionTitle eyebrow="Workshop" number="04"><span id="services-title">Car services</span></SectionTitle></Reveal>
          <SlantButton as={Link} to="/service" variant="outline">All services</SlantButton>
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((svc, i) => (
            <Reveal as="li" key={svc.service_type_id} delay={(i % 4) * 60}
              className="flex h-full flex-col rounded-ae border border-line bg-surface p-6 shadow-ae-card">
              <span className="inline-flex h-10 w-10 items-center justify-center bg-night text-white"><Icons.Wrench className="h-5 w-5" /></span>
              <h3 className="mt-4 font-semibold">{svc.name}</h3>
              {svc.description && <p className="mt-1 line-clamp-2 text-sm text-ink-muted">{svc.description}</p>}
              <p className="ae-tabular mt-3 text-sm">From <span className="font-semibold">{formatPrice(svc.base_price, false)}</span></p>
              <div className="mt-auto pt-4">
                <SlantButton as={Link} to="/service" variant="ghost" aria-label={`About ${svc.name}`}>Details</SlantButton>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ── 6. Visit us ────────────────────────────────────────────────────────── */
function VisitUs() {
  return (
    <section aria-labelledby="visit-title" className="ae-section bg-night text-white">
      <div className="ae-container grid gap-12 lg:grid-cols-2 lg:items-center">
        <div>
          <Reveal><SectionTitle tone="dark" eyebrow="Visit us" number="05"><span id="visit-title">{SHOWROOM.name}</span></SectionTitle></Reveal>
          <address className="mt-8 space-y-4 not-italic text-night-muted">
            <p className="flex items-start gap-3"><Icons.MapPin className="mt-0.5 h-5 w-5 shrink-0 text-white" />{SHOWROOM.address}</p>
            <p className="flex items-start gap-3"><Icons.Phone className="mt-0.5 h-5 w-5 shrink-0 text-white" />{SHOWROOM.phone}</p>
            <p className="flex items-start gap-3"><Icons.Clock className="mt-0.5 h-5 w-5 shrink-0 text-white" />{SHOWROOM.hours}</p>
          </address>
          <SlantButton as={Link} to="/contact" variant="onDark" className="mt-8">Contact</SlantButton>
        </div>
        <Reveal>
          <div className="ae-hatch relative flex aspect-[4/3] items-center justify-center rounded-ae border border-night-2" role="img"
            aria-label="Map placeholder: the showroom address is a demo placeholder, so no map is shown">
            <div className="text-center">
              <Icons.MapPin className="mx-auto h-10 w-10 text-accent-on-dark" />
              <p className="ae-label mt-3 text-white">Map placeholder</p>
              <p className="mt-1 text-sm text-night-muted">Demo address, no live map</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ── 7. Closing CTA band ────────────────────────────────────────────────── */
function CtaBand() {
  const { loggedIn } = useAuth();
  return (
    <section aria-labelledby="cta-title" className="bg-accent text-white">
      <div className="ae-container flex flex-col items-start gap-8 py-16 sm:py-20 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="cta-title" className="ae-display ae-section-title text-white">Ready for your next car?</h2>
          <p className="mt-3 max-w-xl text-white/90">Browse the showroom, then reserve or buy online with your demo wallet.</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <SlantButton as={Link} to="/cars" variant="white">Browse cars</SlantButton>
          {loggedIn
            ? <SlantButton as={Link} to="/account" variant="onDark" arrow={false}>My account</SlantButton>
            : <SlantButton as={Link} to="/signup" variant="onDark" arrow={false}>Create account</SlantButton>}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const [vehicles, setVehicles] = useState([]);
  const [total, setTotal] = useState(0);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.allSettled([getVehicles({ page_size: LIST_SIZE, sort: 'newest' }), getServiceTypes()]).then(([cars, svc]) => {
      if (!active) return;
      if (cars.status === 'fulfilled') {
        setVehicles(cars.value.data.items || []);
        setTotal(cars.value.data.total ?? 0);
      } else {
        setFailed(true);
      }
      if (svc.status === 'fulfilled') setServices(svc.value.data || []);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const slides = useMemo(() => vehicles
    .filter((v) => v.stock_quantity > 0 && v.main_image_url)
    .slice(0, 5)
    .map((v) => ({
      id: v.vehicle_id,
      make: v.make,
      model: v.model,
      imageUrl: v.main_image_url,
      alt: carName(v),
      href: `/cars/${v.vehicle_id}`,
      strap: [formatPrice(v.price, false), String(v.year), v.fuel_type].filter(Boolean).join(' · '),
    })), [vehicles]);

  return (
    <div className="bg-paper text-ink">
      <h1 className="sr-only">AutoEdge Car Showroom</h1>
      {loading ? <HeroSkeleton /> : <HeroSlider slides={slides} />}
      <PhotoTiles vehicles={vehicles} complete={vehicles.length >= total && total > 0} />
      <NewestCars vehicles={vehicles} loading={loading} failed={failed} />
      <WhyAutoEdge />
      <Services services={services} />
      <VisitUs />
      <CtaBand />
      <CompareBar />
    </div>
  );
}
