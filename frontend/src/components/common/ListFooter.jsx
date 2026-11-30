import { Pagination, rangeText } from "../../ui/kit";

/*
 * ListFooter (staff) — Phase 9c fixes: one footer for every list: "Showing 11–20 of 25 customers" plus the kit page
 * buttons when there is more than one page. Works for server-side paging (total from the API) and browser-side
 * paging (pageSlice).
 */
export default function ListFooter({ page, pageSize, total, noun, onPage }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
      <span className="ae-tabular text-sm text-ink-muted" aria-live="polite">{rangeText(page, pageSize, total, noun)}</span>
      {pages > 1 && <Pagination page={page} pages={pages} onChange={onPage} />}
    </div>
  );
}
