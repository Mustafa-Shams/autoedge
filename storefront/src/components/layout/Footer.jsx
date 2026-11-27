import { Link } from 'react-router-dom';
import { Icons, Monogram } from '../../ui/kit';
import { SHOWROOM } from '../../config/showroom';

/**
 * Dark textured footer: centred monogram and wordmark, showroom (demo) details, link columns,
 * demo-project notice with photo credits, and "Scroll to the top".
 */
const COLUMNS = [
  { title: 'Browse', links: [['/cars', 'All cars'], ['/compare', 'Compare cars'], ['/emi-calculator', 'EMI calculator']] },
  { title: 'Services', links: [['/service', 'Car service'], ['/trade-in', 'Trade-in'], ['/about', 'About us'], ['/contact', 'Contact']] },
  { title: 'Account', links: [['/account', 'My account'], ['/account/wishlist', 'Wishlist'], ['/account/bank', 'Demo wallet']] },
];

function scrollToTop() {
  const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
}

const YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="ae-tiles mt-auto text-white">
      <div className="ae-container py-14 sm:py-16">
        <Link to="/" className="mx-auto flex w-fit flex-col items-center gap-3 text-white" aria-label="AutoEdge home">
          <Monogram className="h-12 w-12" />
          <span className="font-display text-lg uppercase tracking-[0.32em]">AutoEdge</span>
        </Link>

        <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <section aria-labelledby="footer-showroom">
            <h2 id="footer-showroom" className="ae-label mb-4 text-accent-on-dark">{SHOWROOM.name}</h2>
            <address className="space-y-1.5 text-sm not-italic text-night-muted">
              <p>{SHOWROOM.address}</p>
              <p>{SHOWROOM.phone}</p>
              <p>{SHOWROOM.hours}</p>
            </address>
          </section>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="ae-label mb-4 text-accent-on-dark">{col.title}</h2>
              <ul className="space-y-1">
                {col.links.map(([to, label]) => (
                  <li key={to}>
                    <Link to={to} className="inline-flex min-h-[32px] items-center text-sm text-night-muted transition-colors hover:text-white">{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 rounded-ae border border-night-2 bg-night/60 p-4 text-xs leading-relaxed text-night-muted">
          <p><span className="font-semibold text-white">Demo project.</span> AutoEdge is a university project, not a real dealership.
            No real money is involved; all payments use simulated bank accounts.</p>
          <p className="mt-1">Car photos courtesy of Pexels and Wikimedia Commons contributors. Images are for illustration only.</p>
        </div>

        <div className="mt-10 flex flex-col items-center gap-6">
          <button type="button" onClick={scrollToTop}
            className="ae-label inline-flex min-h-[44px] flex-col items-center gap-1 text-night-muted transition-colors hover:text-white">
            <Icons.ArrowUp className="h-4 w-4" />
            Scroll to the top
          </button>
          <div className="flex w-full flex-col items-center justify-between gap-2 border-t border-night-2 pt-6 text-xs text-night-muted sm:flex-row">
            <p>&copy; {YEAR} AutoEdge. University demo project.</p>
            <p>Built with React, FastAPI and PostgreSQL</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
