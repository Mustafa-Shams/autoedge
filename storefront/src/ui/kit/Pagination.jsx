// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import IconButton from './IconButton';
import { ChevronLeft, ChevronRight } from './icons';

/** Compact page control for staff tables: Previous, "Page n of N", Next. */
export default function Pagination({ page, pages, onChange, className = '' }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className={cx('flex items-center gap-2', className)}>
      <IconButton label="Previous page" onClick={() => onChange(page - 1)} disabled={page <= 1}><ChevronLeft /></IconButton>
      <span className="ae-tabular text-sm text-ink-muted" aria-live="polite">Page {page} of {pages}</span>
      <IconButton label="Next page" onClick={() => onChange(page + 1)} disabled={page >= pages}><ChevronRight /></IconButton>
    </nav>
  );
}
