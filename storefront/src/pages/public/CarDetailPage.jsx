/**
 * CarDetailPage — full vehicle detail per spec 11.4 and 11.2 (Phase 5 layout and styling).
 * Gallery with lightbox, sticky key-facts panel with the action stack, mobile bottom bar, specs, description, EMI
 * mini-calculator, reviews (+ review form for logged-in users), similar cars. Behaviour and API calls are unchanged:
 * Reserve (checkout modal) / Buy now (checkout page) / Test drive / Enquiry / Finance enquiry / Request this car /
 * Wishlist / Compare / Trade-in link. Out-of-stock: "Request this car" instead of Reserve/Test Drive.
 */
import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getVehicleDetail, getVehicleReviews, getVehicles } from '../../api/publicApi';
import { addToWishlist, removeFromWishlist, getWishlist, requestRestock } from '../../api/storeApi';
import CheckoutModal from '../../components/payment/CheckoutModal';
import TestDriveModal from '../../components/cars/TestDriveModal';
import NewEnquiryModal from '../../components/enquiries/NewEnquiryModal';
import DetailGallery from '../../components/cars/detail/DetailGallery';
import MobileActionBar from '../../components/cars/detail/MobileActionBar';
import CompareSuggestions from '../../components/cars/CompareSuggestions';
import {
  ActionPanel, DetailProblem, DetailSkeleton, EmiSection, ReviewsSection, SimilarCars, SpecSection,
} from '../../components/cars/detail/DetailSections';
import useAuth from '../../hooks/useAuth';
import useCompare from '../../hooks/useCompare';
import { formatDisplayPrice } from '../../utils/formatters';
import { calculateEmi, EMI_DEFAULTS } from '../../utils/emi';
import { errorMessage } from '../../utils/errors';
import { Icons, Reveal, SectionTitle, SlantButton } from '../../ui/kit';

/** The list the visitor came from: the Cars page saves one "catalog-scroll:<search>" entry when a car is opened. */
function savedListSearch() {
  try {
    const key = Object.keys(sessionStorage).find((k) => k.startsWith('catalog-scroll:'));
    return key === undefined ? null : key.slice('catalog-scroll:'.length);
  } catch {
    return null;
  }
}

function Section({ id, eyebrow, title, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-t border-line py-14 sm:py-16">
      <Reveal><SectionTitle eyebrow={eyebrow}><span id={`${id}-title`}>{title}</span></SectionTitle></Reveal>
      <Reveal className="mt-8">{children}</Reveal>
    </section>
  );
}

export default function CarDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { loggedIn } = useAuth();
  const { compareIds, toggle: toggleCompare, isSelected } = useCompare();

  const [vehicle, setVehicle] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({ total: 0, avg_rating: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [retry, setRetry] = useState(0);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewTotal, setReviewTotal] = useState(0);
  const [similar, setSimilar] = useState([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [backSearch] = useState(savedListSearch);

  // Checkout modal state (P38)
  const [showCheckout, setShowCheckout] = useState(false);

  // Test drive modal state (P39)
  const [showTestDrive, setShowTestDrive] = useState(false);

  // Enquiry modal state (P40)
  const [showEnquiry, setShowEnquiry] = useState(false);
  const [enquiryPrefill, setEnquiryPrefill] = useState('');
  const enquiryCategory = enquiryPrefill.startsWith('Finance') ? 'Finance' : 'Vehicle/Price';

  // Restock request state (P41)
  const [restockRequested, setRestockRequested] = useState(false);
  const [restockLoading, setRestockLoading] = useState(false);

  // Wishlist state
  const [inWishlist, setInWishlist] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [wishlistError, setWishlistError] = useState('');

  // EMI mini-calculator state
  const [emiInputs, setEmiInputs] = useState({
    downPaymentPct: EMI_DEFAULTS.downPaymentPct,
    annualRate: EMI_DEFAULTS.annualRate,
    termMonths: EMI_DEFAULTS.termMonths,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        setNotFound(false);
        const [detailRes, reviewsRes] = await Promise.all([
          getVehicleDetail(id),
          getVehicleReviews(id, { page: 1, page_size: 10 }),
        ]);
        setVehicle(detailRes.data);
        setReviews(reviewsRes.data.items || []);
        setReviewStats({
          total: reviewsRes.data.review_count || 0,
          avg_rating: parseFloat(reviewsRes.data.avg_rating) || 0,
        });
        setReviewTotal(reviewsRes.data.total || 0);
        setReviewPage(1);
      } catch (err) {
        if (err.response?.status === 404) {
          setNotFound(true);
          setError('Vehicle not found');
        } else {
          setError('Failed to load vehicle details');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, retry]);

  // Check wishlist status
  useEffect(() => {
    if (!loggedIn) return;
    getWishlist()
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        setInWishlist(list.some((w) => String(w.vehicle_id) === String(id)));
      })
      .catch(() => {});
  }, [id, loggedIn]);

  // Similar cars: the existing catalog query (same body type, else same make), excluding this car. No new endpoint.
  const vehicleId = vehicle?.vehicle_id;
  const bodyType = vehicle?.body_type;
  const make = vehicle?.make;
  useEffect(() => {
    if (!vehicleId) return undefined;
    let active = true;
    (async () => {
      try {
        const queries = [bodyType && { body_type: bodyType }, make && { make }].filter(Boolean);
        let list = [];
        for (const query of queries) {
          const res = await getVehicles({ ...query, sort: 'newest', page: 1, page_size: 8 });
          list = (res.data.items || []).filter((v) => v.vehicle_id !== vehicleId);
          if (list.length) break;
        }
        if (active) setSimilar(list.slice(0, 4));
      } catch {
        if (active) setSimilar([]);
      }
    })();
    return () => { active = false; };
  }, [vehicleId, bodyType, make]);

  // Load more reviews
  const loadMoreReviews = async () => {
    try {
      const nextPage = reviewPage + 1;
      const res = await getVehicleReviews(id, { page: nextPage, page_size: 10 });
      setReviews((prev) => [...prev, ...(res.data.items || [])]);
      setReviewPage(nextPage);
    } catch {
      // silently fail
    }
  };

  // Refresh reviews after submit/edit/delete (P42)
  const refreshReviews = async () => {
    try {
      const res = await getVehicleReviews(id, { page: 1, page_size: 10 });
      setReviews(res.data.items || []);
      setReviewStats({
        total: res.data.review_count || 0,
        avg_rating: parseFloat(res.data.avg_rating) || 0,
      });
      setReviewTotal(res.data.total || 0);
      setReviewPage(1);
    } catch {
      // silently fail
    }
  };

  if (loading) return <DetailSkeleton />;

  if (error || !vehicle) {
    return <DetailProblem notFound={notFound || (!error && !vehicle)} onRetry={() => setRetry((n) => n + 1)} />;
  }

  const isOutOfStock = vehicle.stock_quantity === 0;
  const vehicleName = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const emiResult = calculateEmi({
    price: parseFloat(vehicle.price),
    ...emiInputs,
  });
  const loginFor = (path) => '/login?next=' + encodeURIComponent(path);
  const requireLogin = () => {
    if (loggedIn) return false;
    navigate(loginFor(`/cars/${id}`));
    return true;
  };

  // Gallery — prepend main_image_url as first image (Decision #23)
  const galleryImages = (() => {
    const gallery = [];
    if (vehicle.main_image_url) {
      gallery.push({ image_id: 'main', image_url: vehicle.main_image_url, sort_order: -1 });
    }
    if (vehicle.images) {
      gallery.push(...vehicle.images.filter((img) => img.image_url !== vehicle.main_image_url));
    }
    return gallery;
  })();

  const openReserve = () => { if (!requireLogin()) setShowCheckout(true); };
  const openTestDrive = () => { if (!requireLogin()) setShowTestDrive(true); };
  const openEnquiry = () => {
    if (requireLogin()) return;
    setEnquiryPrefill(`Enquiry about ${vehicleName}`);
    setShowEnquiry(true);
  };
  const askFinance = () => {
    if (requireLogin()) return;
    setEnquiryPrefill(`Finance enquiry — ${vehicleName}`);
    setShowEnquiry(true);
  };
  const requestCar = async () => {
    if (requireLogin()) return;
    if (restockRequested) return;
    try {
      setRestockLoading(true);
      await requestRestock({ vehicle_id: vehicle.vehicle_id });
      setRestockRequested(true);
      // Refresh vehicle data to show updated restock count
      getVehicleDetail(id).then((res) => setVehicle(res.data)).catch(() => {});
    } catch (err) {
      if (err.response?.status === 409) {
        // Already requested
        setRestockRequested(true);
      }
    } finally {
      setRestockLoading(false);
    }
  };
  const toggleWishlist = async () => {
    if (requireLogin()) return;
    try {
      setWishlistLoading(true);
      setWishlistError('');
      if (inWishlist) {
        await removeFromWishlist(vehicle.vehicle_id);
        setInWishlist(false);
      } else {
        await addToWishlist(vehicle.vehicle_id);
        setInWishlist(true);
      }
    } catch (err) {
      setWishlistError(errorMessage(err, 'Your wishlist could not be updated. Please try again.'));
    } finally {
      setWishlistLoading(false);
    }
  };

  // One main (split) action, exactly as before: Reserve when in stock, Request this car when out of stock.
  const primaryAction = (compact = false) => (isOutOfStock ? (
    <SlantButton onClick={requestCar} loading={restockLoading} disabled={restockRequested}
      aria-label={compact ? `${restockRequested ? 'Requested' : loggedIn ? 'Request this car' : 'Log in to request'}: ${vehicleName}` : undefined}>
      {restockRequested
        ? <><Icons.Check className="h-4 w-4" />Requested</>
        : loggedIn ? 'Request this car' : 'Log in to request'}
    </SlantButton>
  ) : (
    <SlantButton onClick={openReserve} arrow={!compact}>Reserve this car</SlantButton>
  ));

  const secondary = isOutOfStock ? (
    <SlantButton variant="outline" arrow={false} onClick={openEnquiry}>Send enquiry</SlantButton>
  ) : (
    <>
      <SlantButton as={Link} to={`/account/checkout/${id}`} variant="outline" arrow={false}>Buy now</SlantButton>
      <SlantButton variant="outline" arrow={false} onClick={openTestDrive}>Book a test drive</SlantButton>
      <SlantButton variant="outline" arrow={false} onClick={openEnquiry}>Send enquiry</SlantButton>
    </>
  );

  const comparing = isSelected(vehicle.vehicle_id);
  const toggles = (
    <>
      <SlantButton variant="outline" arrow={false} onClick={toggleWishlist} disabled={wishlistLoading} aria-pressed={inWishlist}>
        <Icons.Heart className={`h-4 w-4 ${inWishlist ? 'fill-current text-accent' : ''}`} />{inWishlist ? 'In wishlist' : 'Add to wishlist'}
      </SlantButton>
      <SlantButton variant="outline" arrow={false} onClick={() => toggleCompare(vehicle.vehicle_id)} aria-pressed={comparing}>
        <Icons.Compare className={`h-4 w-4 ${comparing ? 'text-accent' : ''}`} />{comparing ? 'Comparing' : 'Compare'}
      </SlantButton>
    </>
  );

  const modalOpen = showCheckout || showTestDrive || showEnquiry || lightboxOpen;
  const backHref = backSearch !== null ? `/cars${backSearch}` : '/cars';
  const jumps = [
    vehicle.description && ['overview', 'Overview'], ['specs', 'Specifications'], ['finance', 'Finance'],
    ['reviews', 'Reviews'], ['compare-similar', 'Compare'], similar.length > 0 && ['similar', 'Similar cars'],
  ].filter(Boolean);

  return (
    <div className="bg-paper text-ink">
      <div className="ae-container pt-4 sm:pt-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-x-2 text-sm text-ink-muted">
              <li><Link to="/" className="inline-flex min-h-[44px] items-center hover:text-accent">Home</Link></li>
              <li aria-hidden="true"><Icons.ChevronRight className="h-3.5 w-3.5" /></li>
              <li><Link to="/cars" className="inline-flex min-h-[44px] items-center hover:text-accent">Cars</Link></li>
              <li aria-hidden="true"><Icons.ChevronRight className="h-3.5 w-3.5" /></li>
              <li aria-current="page" className="text-ink">{vehicle.make} {vehicle.model}</li>
            </ol>
          </nav>
          <Link to={backHref} className="ae-label inline-flex min-h-[44px] items-center gap-2 text-ink hover:text-accent">
            <Icons.ChevronLeft className="h-4 w-4" />{backSearch !== null ? 'Back to results' : 'All cars'}
          </Link>
        </div>

        {/* Desktop: gallery and details on the left, the key-facts panel on the right spanning both rows so it stays
            in view (sticky) while Overview and Specifications scroll past. Mobile order: gallery, panel, details. */}
        <div className="mt-4 grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <DetailGallery key={vehicle.vehicle_id} images={galleryImages} vehicleName={vehicleName} outOfStock={isOutOfStock}
              onLightboxChange={setLightboxOpen} />
          </div>
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <div className="lg:sticky lg:top-24">
              <ActionPanel vehicle={vehicle} reviewStats={reviewStats} wishlistError={wishlistError}
                primary={primaryAction()} secondary={secondary} toggles={toggles}
                tradeInHref={loggedIn ? `/account/trade-ins/new?target=${id}` : loginFor(`/account/trade-ins/new?target=${id}`)} />
            </div>
          </div>
          <div className="min-w-0 lg:col-start-1 lg:row-start-2">
            <nav aria-label="On this page" className="flex flex-wrap gap-x-6 border-t border-line">
              {jumps.map(([anchor, label]) => (
                <a key={anchor} href={`#${anchor}`} className="ae-label inline-flex min-h-[44px] items-center text-ink-muted hover:text-accent">{label}</a>
              ))}
            </nav>

            {vehicle.description && (
              <Section id="overview" eyebrow="About this vehicle" title="Overview">
                <p className="max-w-3xl whitespace-pre-line text-base leading-relaxed text-ink-muted">{vehicle.description}</p>
              </Section>
            )}

            <Section id="specs" eyebrow="Full details" title="Specifications">
              <SpecSection vehicle={vehicle} />
            </Section>
          </div>
        </div>

        <Section id="finance" eyebrow="EMI calculator" title="Finance">
          <EmiSection inputs={emiInputs} setInputs={setEmiInputs} result={emiResult}
            fullHref={`/emi-calculator?vehicle=${vehicle.vehicle_id}&price=${vehicle.price}`} onAskFinance={askFinance} />
        </Section>

        <Section id="reviews" eyebrow="What owners say" title="Reviews">
          <ReviewsSection vehicleId={id} loggedIn={loggedIn} reviews={reviews} stats={reviewStats} total={reviewTotal}
            onLoadMore={loadMoreReviews} onRefresh={refreshReviews} />
        </Section>

        <Section id="compare-similar" eyebrow="Side by side" title="Compare with similar">
          <p className="-mt-2 mb-5 max-w-2xl text-sm text-ink-muted">
            Cars like this one, chosen by body type, price (within 25%) and brand. Tap Add to put one in your comparison;
            nothing is added for you.{!comparing && ' Add this car too with the Compare button above.'}
          </p>
          <CompareSuggestions baseId={vehicle.vehicle_id} selectedIds={compareIds} onAdd={toggleCompare} />
        </Section>

        {similar.length > 0 && (
          <Section id="similar" eyebrow="You may also like" title="Similar cars">
            <SimilarCars cars={similar} compareIds={compareIds} onCompare={toggleCompare} />
          </Section>
        )}
      </div>

      <MobileActionBar priceLabel={formatDisplayPrice(vehicle.price)} hidden={modalOpen}>{primaryAction(true)}</MobileActionBar>

      {/* Compare bar */}

      {/* Checkout modal (P38) */}
      <CheckoutModal
        isOpen={showCheckout}
        onClose={() => setShowCheckout(false)}
        vehicle={vehicle}
        onSuccess={() => {
          // Refresh vehicle data to show updated stock
          getVehicleDetail(id).then((res) => setVehicle(res.data)).catch(() => {});
        }}
      />

      {/* Test drive modal (P39) */}
      <TestDriveModal
        isOpen={showTestDrive}
        onClose={() => setShowTestDrive(false)}
        vehicle={vehicle}
      />

      {/* Enquiry modal (P40) */}
      <NewEnquiryModal
        isOpen={showEnquiry}
        onClose={() => setShowEnquiry(false)}
        onCreated={() => {
          setShowEnquiry(false);
          navigate('/account/enquiries');
        }}
        vehicleId={vehicle.vehicle_id}
        prefillSubject={enquiryPrefill}
        defaultCategory={enquiryCategory}
      />
    </div>
  );
}
