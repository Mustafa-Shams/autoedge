/**
 * NotFoundPage — 404 page for unmatched routes.
 * Phase 7: the shared page-title band (breadcrumb, serif h1, subtitle) and the same actions as before
 * (Back, Go home, Browse cars).
 */
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../components/layout/PageHeader';
import { Icons, LogoMark, SlantButton } from '../ui/kit';

export default function NotFoundPage() {
  const navigate = useNavigate();
  const back = () => (window.history.length > 2 ? navigate(-1) : navigate('/'));
  return (
    <div className="bg-paper text-ink">
      <PageHeader crumbs={[{ label: 'Page not found' }]} eyebrow="Error 404" title="Page not found"
        subtitle="The page you're looking for doesn't exist or has been moved." />
      <section className="ae-container flex flex-col items-start gap-8 py-16 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <SlantButton as={Link} to="/">Go home</SlantButton>
          <SlantButton as={Link} to="/cars" variant="outline" arrow={false}>Browse cars</SlantButton>
          <button type="button" onClick={back} className="ae-label inline-flex min-h-[44px] items-center gap-2 px-1 text-ink-muted hover:text-accent">
            <Icons.ChevronLeft className="h-4 w-4" />Back
          </button>
        </div>
        <div className="flex items-center gap-4 text-ink/15" aria-hidden="true">
          <span data-ae-deco="404" className="ae-deco ae-display text-8xl leading-none" />
          <span className="opacity-60"><LogoMark height={88} /></span>
        </div>
      </section>
    </div>
  );
}
