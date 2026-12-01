/**
 * ServiceInfoPage — service types, technicians, "Book a service" CTA.
 * Spec 11.2 — uses /public/service-types and /public/technicians.
 * Phase 7: page-title band, service cards (real prices from the API only), technician cards, a night CTA band.
 * Booking itself is the account page /account/service-bookings/new (login required, unchanged).
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getServiceTypes, getTechnicians } from '../../api/publicApi';
import PageHeader from '../../components/layout/PageHeader';
import useAuth from '../../hooks/useAuth';
import { formatDisplayPrice, formatPrice } from '../../utils/formatters';
import { Icons, Reveal, SectionTitle, Skeleton, SlantButton } from '../../ui/kit';
import PersonPhoto from '../../components/common/PersonPhoto';

const BOOK_PATH = '/account/service-bookings/new';

export default function ServiceInfoPage() {
  const { loggedIn } = useAuth();
  const [services, setServices] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [svcRes, techRes] = await Promise.allSettled([
          getServiceTypes(),
          getTechnicians(),
        ]);
        if (svcRes.status === 'fulfilled') setServices(svcRes.value.data);
        if (techRes.status === 'fulfilled') setTechnicians(techRes.value.data);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="bg-paper text-ink">
      <PageHeader crumbs={[{ label: 'Service' }]} eyebrow="Workshop" title="Car service"
        subtitle="Professional maintenance and repairs from our team of certified technicians. Book your service appointment online." />

      {/* Service types */}
      <section aria-labelledby="services-title" className="ae-section">
        <div className="ae-container">
          <Reveal><SectionTitle eyebrow="What we do" number="01"><span id="services-title">Our services</span></SectionTitle></Reveal>
          {loading ? (
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true" aria-label="Loading services">
              {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-44 rounded-ae" />)}
            </div>
          ) : (
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {services.map((svc, i) => (
                <Reveal as="li" key={svc.service_type_id} delay={Math.min(i, 7) * 50} className="flex">
                  {/* The whole card books this service (login first if needed, then car, date and slot, confirm). */}
                  <Link to={`/account/service-bookings/new?service=${svc.service_type_id}`}
                    aria-label={`Book this service: ${svc.name}`}
                    className="ae-lift group flex w-full flex-col rounded-ae border border-line bg-surface p-6 text-ink transition-colors hover:border-ink focus-visible:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
                  <Icons.Wrench className="h-6 w-6 text-accent" />
                  <h3 className="ae-display mt-4 text-xl uppercase leading-tight">{svc.name}</h3>
                  <p className="ae-tabular mt-2 text-lg font-semibold">{formatDisplayPrice(svc.base_price)}</p>
                  <ul className="mt-3 space-y-1.5 text-sm text-ink-muted">
                    {/* The API field is duration_minutes; the row is hidden when it is missing. */}
                    {svc.duration_minutes != null && (
                      <li className="flex items-center gap-2"><Icons.Clock className="h-4 w-4 shrink-0" />~{svc.duration_minutes} minutes</li>
                    )}
                    <li className="flex items-center gap-2"><Icons.Wallet className="h-4 w-4 shrink-0" />Booking fee: {formatPrice(svc.booking_fee)}</li>
                    {svc.required_specialty && (
                      <li className="flex items-center gap-2"><Icons.Key className="h-4 w-4 shrink-0" />Requires: {svc.required_specialty}</li>
                    )}
                  </ul>
                  <span aria-hidden="true" className="ae-label mt-auto inline-flex items-center gap-1.5 pt-5 text-accent group-hover:text-accent-hover">
                    Book this service<Icons.ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1 group-focus-visible:translate-x-1" />
                  </span>
                  </Link>
                </Reveal>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Technicians */}
      {technicians.length > 0 && (
        <section aria-labelledby="tech-title" className="ae-section border-t border-line">
          <div className="ae-container">
            <Reveal><SectionTitle eyebrow="The team" number="02"><span id="tech-title">Our technicians</span></SectionTitle></Reveal>
            <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {technicians.map((tech, i) => (
                <Reveal as="li" key={tech.user_id} delay={Math.min(i, 5) * 60} className="flex items-start gap-4 rounded-ae border border-line p-6">
                  <PersonPhoto src={tech.photo_url} name={tech.full_name} alt={tech.full_name} className="h-16 w-16" initialClassName="text-2xl" />
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold">{tech.full_name}</h3>
                    <p className="text-sm font-medium text-accent">{tech.specialty}</p>
                    {tech.years_experience && <p className="mt-0.5 text-xs text-ink-muted">{tech.years_experience} years experience</p>}
                    {tech.bio && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{tech.bio}</p>}
                  </div>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* CTA */}
      <section aria-labelledby="book-title" className="bg-night py-16 text-white sm:py-20">
        <Reveal className="ae-container flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl lg:max-w-md lg:shrink">
            <h2 id="book-title" className="ae-display text-3xl uppercase sm:text-4xl">Ready to book?</h2>
            <p className="mt-3 text-night-muted">
              Create an account to schedule service appointments, track your bookings, and manage your garage.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-start gap-4 lg:shrink-0 lg:flex-nowrap">
            {loggedIn ? (
              <SlantButton as={Link} to={BOOK_PATH}>Book a service</SlantButton>
            ) : (
              <>
                <SlantButton as={Link} to="/signup">Create account</SlantButton>
                <SlantButton as={Link} to={`/login?next=${encodeURIComponent(BOOK_PATH)}`} variant="onDark" arrow={false}>Log in to book</SlantButton>
              </>
            )}
            <SlantButton as={Link} to="/cars" variant="onDark" arrow={false}>Browse cars</SlantButton>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
