/**
 * ContactPage — static page with "Demo project" note (spec 11.2).
 * Phase 7: page-title band, showroom details and opening hours (config/showroom.js, "(demo)" kept), a message
 * block that opens the existing enquiry form (NewEnquiryModal: same fields, rules and API; logged-in customers, as
 * enquiries require an account — visitors are sent to log in first), quick links and a map placeholder (no embed).
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../../components/layout/PageHeader';
import NewEnquiryModal from '../../components/enquiries/NewEnquiryModal';
import useAuth from '../../hooks/useAuth';
import { SHOWROOM } from '../../config/showroom';
import { Alert, Icons, Reveal, SlantButton } from '../../ui/kit';

const DETAILS = [
  { icon: Icons.Phone, label: 'Phone', value: SHOWROOM.phone },
  { icon: Icons.MapPin, label: 'Address', value: SHOWROOM.address },
  { icon: Icons.Clock, label: 'Opening hours', value: SHOWROOM.hours },
];

export default function ContactPage() {
  const { loggedIn } = useAuth();
  const navigate = useNavigate();
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  const startEnquiry = () => {
    if (!loggedIn) {
      navigate('/login?next=' + encodeURIComponent('/contact'));
      return;
    }
    setEnquiryOpen(true);
  };

  return (
    <div className="bg-paper text-ink">
      <PageHeader crumbs={[{ label: 'Contact' }]} eyebrow="Get in touch" title="Contact us"
        subtitle="Have questions about a vehicle, need help with your account, or want to learn more about our services? We're here to help." />

      <div className="ae-container grid gap-10 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
        {/* Details */}
        <Reveal as="section" aria-labelledby="details-title">
          <h2 id="details-title" className="ae-display text-2xl uppercase">{SHOWROOM.name}</h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {DETAILS.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-4 py-4">
                <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                <dl>
                  <dt className="ae-label text-ink-muted">{label}</dt>
                  <dd className="mt-1 text-ink">{value}</dd>
                </dl>
              </div>
            ))}
            <div className="flex items-start gap-4 py-4">
              <Icons.Info aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <dl>
                <dt className="ae-label text-ink-muted">Enquiries</dt>
                <dd className="mt-1 text-ink">
                  For vehicle-specific questions, use the{' '}
                  <Link to="/cars" className="ae-link font-semibold">enquiry feature</Link>{' '}on any car page.
                </dd>
              </dl>
            </div>
          </div>
          {/* Map placeholder: no external map is embedded in the demo. */}
          <div className="relative mt-8 flex aspect-[16/9] items-center justify-center overflow-hidden rounded-ae bg-night text-white" role="img"
            aria-label={`Map placeholder for ${SHOWROOM.address}`}>
            <span aria-hidden="true" className="ae-hatch absolute inset-0" />
            <span className="relative flex flex-col items-center gap-2 px-6 text-center">
              <Icons.MapPin className="h-8 w-8 text-accent-on-dark" />
              <span className="text-sm text-night-muted">{SHOWROOM.address}</span>
              <span className="ae-label text-night-muted">Map not shown in the demo</span>
            </span>
          </div>
        </Reveal>

        {/* Message */}
        <Reveal as="section" aria-labelledby="message-title" className="space-y-6">
          <div className="rounded-ae border border-line p-6 sm:p-8">
            <h2 id="message-title" className="ae-display text-2xl uppercase">Send us a message</h2>
            <p className="mt-3 text-ink-muted">
              Messages go to the right team: sales for cars and finance, service reception for repairs, reception for
              everything else. You can follow the reply in your account.
            </p>
            <SlantButton onClick={startEnquiry} className="mt-6">{loggedIn ? 'Write a message' : 'Log in to message'}</SlantButton>
          </div>
          <Alert tone="warning" title="Demo project">
            This is not a real dealership. For vehicle-related questions in this demo, use the in-app enquiry system.
          </Alert>
          <div>
            <h2 className="ae-label text-ink-muted">Quick links</h2>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {[['/cars', 'Browse our inventory'], ['/service', 'View service options'], ['/signup', 'Create an account']].map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="flex min-h-[48px] items-center justify-between gap-3 text-ink hover:text-accent">
                    {label}<Icons.ChevronRight className="h-4 w-4" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>

      <NewEnquiryModal
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        onCreated={() => {
          setEnquiryOpen(false);
          navigate('/account/enquiries');
        }}
      />
    </div>
  );
}
