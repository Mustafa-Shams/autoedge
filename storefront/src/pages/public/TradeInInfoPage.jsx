/**
 * TradeInInfoPage — how trade-in works, "Start trade-in" CTA.
 * Spec 11.2, 7.7.
 * Phase 7: page-title band, numbered steps with serif headings, checklist, estimate note and the same CTA targets
 * (sign up; existing customers log in and use Account → Trade-Ins → New). The account trade-in form is Phase 8.
 */
import { Link } from 'react-router-dom';
import PageHeader from '../../components/layout/PageHeader';
import { Alert, Icons, Reveal, SectionTitle, SlantButton } from '../../ui/kit';

const STEPS = [
  {
    num: '1',
    title: 'Submit your vehicle details',
    desc: 'Fill in your car\'s make, model, year, mileage, and condition. Upload 3-8 photos of your vehicle.',
  },
  {
    num: '2',
    title: 'Get an indicative estimate',
    desc: 'Our system calculates an estimated trade-in value based on current market data and your vehicle\'s condition.',
  },
  {
    num: '3',
    title: 'Receive our offer',
    desc: 'Our team reviews your submission and makes a fair offer within 1-2 business days.',
  },
  {
    num: '4',
    title: 'Accept and use the credit',
    desc: 'Accept the offer and the trade-in credit is applied toward your next vehicle purchase at AutoEdge.',
  },
];

const NEEDS = [
  'Vehicle make, model, and year',
  'Current mileage',
  'Condition assessment (Excellent, Good, Fair, Poor)',
  '3-8 clear photos (JPG, PNG, or WebP, max 5 MB each)',
  'Any additional notes about the vehicle',
  'Active AutoEdge account',
];

export default function TradeInInfoPage() {
  return (
    <div className="bg-paper text-ink">
      <PageHeader crumbs={[{ label: 'Trade-in' }]} eyebrow="Trade-in" title="Trade in your car"
        subtitle="Get a fair value for your current vehicle and use the credit toward your next purchase." />

      {/* How it works */}
      <section aria-labelledby="how-title" className="ae-section">
        <div className="ae-container">
          <Reveal><SectionTitle eyebrow="Four steps" number="01"><span id="how-title">How it works</span></SectionTitle></Reveal>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <Reveal as="li" key={step.num} delay={i * 70} className="border-t-2 border-ink pt-5">
                <span aria-hidden="true" className="ae-display block text-5xl leading-none text-accent">{step.num}</span>
                <h3 className="ae-display mt-4 text-xl uppercase leading-tight">
                  <span className="sr-only">Step {step.num}: </span>{step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.desc}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* What we need + estimate note */}
      <section aria-labelledby="needs-title" className="ae-section border-t border-line">
        <div className="ae-container grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <Reveal>
            <SectionTitle eyebrow="Before you start" number="02"><span id="needs-title">What you&apos;ll need</span></SectionTitle>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {NEEDS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm">
                  <Icons.Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /><span>{item}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal className="self-start rounded-ae bg-night p-8 text-white">
            <h3 className="ae-display text-2xl uppercase">How we estimate value</h3>
            <p className="mt-3 text-sm leading-relaxed text-night-muted">
              Our indicative estimate is based on the vehicle&apos;s market value, adjusted for age, mileage, and condition.
              The formula considers depreciation rates, current market prices for similar vehicles, and the condition
              multiplier you provide. The final offer may differ after our team&apos;s detailed review.
            </p>
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section aria-labelledby="start-title" className="ae-section border-t border-line">
        <Reveal className="ae-container flex flex-col items-start gap-5">
          <h2 id="start-title" className="ae-display text-3xl uppercase">Ready to start?</h2>
          <SlantButton as={Link} to="/signup">Create account to start</SlantButton>
          <p className="text-sm text-ink-muted">
            Already have an account?{' '}
            <Link to="/login" className="ae-link font-semibold">Log in</Link>
            {' '}and go to Account → Trade-Ins → New.
          </p>
          <Alert tone="warning" title="Demo project" className="mt-6 w-full">
            This is a university project. Trade-in submissions use simulated valuations. No real money or vehicle
            exchanges are involved. Photos are uploaded to Cloudinary for demonstration purposes.
          </Alert>
        </Reveal>
      </section>
    </div>
  );
}
