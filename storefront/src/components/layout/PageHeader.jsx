import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { Icons, SectionTitle } from '../../ui/kit';

/**
 * PageHeader — the shared page-title band (Phase 4 pattern, extracted in Phase 7): breadcrumb (Home › … › current),
 * eyebrow, the page's single serif uppercase h1, a one-line subtitle (live text allowed: `live` adds aria-live) and
 * optional actions on the right. crumbs: [{ label, to? }] after Home; the last one is the current page.
 */
export default function PageHeader({ crumbs = [], eyebrow, title, subtitle, live = false, actions, children }) {
  return (
    <section className="border-b border-line bg-paper">
      <div className="ae-container pb-8 pt-6 sm:pb-10 sm:pt-8">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-2 text-sm text-ink-muted">
            <li><Link to="/" className="inline-flex min-h-[44px] items-center hover:text-accent">Home</Link></li>
            {crumbs.map((crumb, i) => (
              <Fragment key={crumb.label}>
                <li aria-hidden="true"><Icons.ChevronRight className="h-3.5 w-3.5" /></li>
                {i === crumbs.length - 1 || !crumb.to
                  ? <li aria-current={i === crumbs.length - 1 ? 'page' : undefined} className="text-ink">{crumb.label}</li>
                  : <li><Link to={crumb.to} className="inline-flex min-h-[44px] items-center hover:text-accent">{crumb.label}</Link></li>}
              </Fragment>
            ))}
          </ol>
        </nav>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="min-w-0">
            <SectionTitle level={1} size="page" eyebrow={eyebrow}>{title}</SectionTitle>
            {subtitle && <p className="mt-3 max-w-2xl text-ink-muted" aria-live={live ? 'polite' : undefined}>{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
        </div>
        {children}
      </div>
    </section>
  );
}
