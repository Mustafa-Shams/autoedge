// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import IconButton from './IconButton';
import { ChevronLeft, ChevronRight } from './icons';
import { pageWindow } from './table';

/**
 * Page control for staff tables (Phase 9c fixes): Previous, up to five page-number buttons around the current page
 * (aria-current="page"), Next. Nothing is shown for a single page.
 */
export default function Pagination({ page, pages, onChange, className = '' }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className={cx('flex items-center gap-1', className)}>
      <IconButton label="Previous page" onClick={() => onChange(page - 1)} disabled={page <= 1}><ChevronLeft /></IconButton>
      {pageWindow(page, pages).map((pn) => (
        <button key={pn} type="button" onClick={() => onChange(pn)} aria-current={pn === page ? 'page' : undefined} aria-label={`Page ${pn}`}
          className={cx('ae-tabular inline-flex h-11 min-w-[2.75rem] items-center justify-center rounded-ae-sm text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
            pn === page ? 'bg-ink text-white' : 'text-ink hover:bg-ink/[0.05]')}>{pn}</button>
      ))}
      <IconButton label="Next page" onClick={() => onChange(page + 1)} disabled={page >= pages}><ChevronRight /></IconButton>
    </nav>
  );
}
