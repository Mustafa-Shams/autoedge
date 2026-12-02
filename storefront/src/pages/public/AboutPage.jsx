/**
 * AboutPage — static page with "Demo project" note (spec 11.2).
 * Phase 7: page-title band, a short honest story, live counts from existing public endpoints (the old page had
 * hard-coded numbers), the five points the old page listed, the showroom block (config/showroom.js, "(demo)" kept),
 * the demo notice, and a small design-inspiration credit.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getServiceTypes, getTechnicians, getVehicles } from '../../api/publicApi';
import PageHeader from '../../components/layout/PageHeader';
import AuthSidePanel from '../../components/auth/AuthSidePanel';
import { PANEL_ART } from '../../config/panelArt';
import { SHOWROOM } from '../../config/showroom';
import { Alert, Icons, Reveal, SectionTitle, SlantButton } from '../../ui/kit';

const OFFER = [
  'Online vehicle reservations with secure deposit system',
  'Convenient test drive scheduling',
  'Professional car servicing by certified technicians',
  'Fair trade-in valuations for your current vehicle',
  'Transparent pricing with EMI calculator',
];

export default function AboutPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.allSettled([getVehicles({ page: 1, page_size: 1 }), getServiceTypes(), getTechnicians()]).then(([cars, services, techs]) => {
      if (!active) return;
      setStats([
        cars.status === 'fulfilled' && { num: cars.value.data.total, label: 'Cars in the showroom' },
        services.status === 'fulfilled' && { num: services.value.data.length, label: 'Service types' },
        techs.status === 'fulfilled' && { num: techs.value.data.length, label: 'Technicians' },
      ].filter(Boolean));
    });
    return () => { active = false; };
  }, []);

  return (
    <div className="bg-paper text-ink">
      <PageHeader crumbs={[{ label: 'About' }]} eyebrow="Our story" title="About AutoEdge"
        subtitle="A modern online car showroom, built as a university demonstration project." />

      {/* Story */}
      <section aria-labelledby="story-title" className="ae-section">
        <div className="ae-container grid gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center">
          <Reveal>
            <SectionTitle eyebrow="Who we are" number="01"><span id="story-title">The showroom, online</span></SectionTitle>
            <div className="mt-8 max-w-2xl space-y-4 text-lg leading-relaxed text-ink-muted">
              <p>
                AutoEdge is a modern online car showroom that brings the dealership experience to your fingertips.
                Browse our curated selection of vehicles, compare specifications side by side, calculate your financing
                options, and reserve your dream car — all from the comfort of your home.
              </p>
              <p>
                It is a student project: the cars, prices and the bank are demo data, so you can try every step of buying,
                servicing and trading in a car without spending anything.
              </p>
            </div>
          </Reveal>
          <Reveal>
            {/* Shared brand panel with the wide brand artwork (it carries the shield, name and tagline). Hidden below 1024px. */}
            <AuthSidePanel compact brandInImage image={PANEL_ART.wide} className="rounded-ae"
              line="A university demo showroom: real buying journeys, simulated money." />
          </Reveal>
        </div>
      </section>

      {/* Live numbers */}
      {stats && stats.length > 0 && (
        <section aria-label="AutoEdge in numbers" className="border-y border-line">
          <dl className="ae-container grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {stats.map((stat) => (
              <Reveal key={stat.label} className="px-2 py-8 sm:px-8 sm:py-10">
                <dt className="ae-label text-ink-muted">{stat.label}</dt>
                <dd className="ae-display ae-tabular mt-2 text-5xl text-ink">{stat.num}</dd>
              </Reveal>
            ))}
          </dl>
        </section>
      )}

      {/* What we offer */}
      <section aria-labelledby="offer-title" className="ae-section">
        <div className="ae-container">
          <Reveal><SectionTitle eyebrow="What you can do" number="02"><span id="offer-title">What we offer</span></SectionTitle></Reveal>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {OFFER.map((item, i) => (
              <Reveal as="li" key={item} delay={i * 50} className="flex items-start gap-3 rounded-ae border border-line p-5">
                <Icons.Check className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                <span>{item}</span>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* Showroom */}
      <section aria-labelledby="visit-title" className="bg-night py-16 text-white sm:py-20">
        <Reveal className="ae-container grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="ae-label text-accent-on-dark">Visit us</p>
            <h2 id="visit-title" className="ae-display mt-3 text-3xl uppercase sm:text-4xl">{SHOWROOM.name}</h2>
            <ul className="mt-6 space-y-3 text-night-muted">
              <li className="flex items-start gap-3"><Icons.MapPin className="mt-0.5 h-5 w-5 shrink-0 text-white" />{SHOWROOM.address}</li>
              <li className="flex items-start gap-3"><Icons.Phone className="mt-0.5 h-5 w-5 shrink-0 text-white" />{SHOWROOM.phone}</li>
              <li className="flex items-start gap-3"><Icons.Clock className="mt-0.5 h-5 w-5 shrink-0 text-white" />{SHOWROOM.hours}</li>
            </ul>
          </div>
          <div className="flex flex-wrap gap-4 lg:justify-end">
            <SlantButton as={Link} to="/contact">Contact us</SlantButton>
            <SlantButton as={Link} to="/cars" variant="onDark" arrow={false}>Browse cars</SlantButton>
          </div>
        </Reveal>
      </section>

      {/* Demo project disclaimer + credit */}
      <section className="ae-container py-12">
        <Alert tone="warning" title="Demo project notice">
          AutoEdge is a university demonstration project and is <strong>not a real car dealership</strong>.
          No real money is involved — all transactions use a simulated banking system. Vehicle images are
          for illustration purposes only. This project showcases modern full-stack web development with
          React, FastAPI, and PostgreSQL.
        </Alert>
        <p className="mt-8 text-xs text-ink-muted">Design inspiration: formulaauto.dk</p>
      </section>
    </div>
  );
}
