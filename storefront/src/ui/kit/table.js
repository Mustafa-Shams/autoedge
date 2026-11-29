// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/** Pure helpers for the kit DataTable (tested in table.test.js). */

/** Clicking a column header: same column toggles asc/desc, a new column starts ascending. */
export function nextSort(sort, key) {
  if (sort && sort.key === key) return { key, direction: sort.direction === 'asc' ? 'desc' : 'asc' };
  return { key, direction: 'asc' };
}

/** aria-sort value for a header cell. */
export function ariaSort(sort, key) {
  if (!sort || sort.key !== key) return 'none';
  return sort.direction === 'asc' ? 'ascending' : 'descending';
}

/** Columns a DataTable shows (`hidden` ones dropped). Table vs cards and `hideNarrow` are CSS rules (base.css .ae-dt). */
export function visibleColumns(columns) {
  return (columns || []).filter((c) => !c.hidden);
}

/** Browser-side paging for lists whose endpoint has no total: the rows of `page` (1-based) and the page count. */
export function pageSlice(rows, page, pageSize) {
  const list = rows || [];
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  const current = Math.min(Math.max(1, page), pages);
  return { rows: list.slice((current - 1) * pageSize, current * pageSize), pages, page: current, total: list.length };
}

/** "Showing 11–20 of 57 vehicles" (en dash; nothing shown when empty). */
export function rangeText(page, pageSize, total, noun = 'items') {
  if (!total) return `No ${noun}`;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return `Showing ${start}–${end} of ${total} ${noun}`;
}

/** Up to `size` page numbers centred on the current page. */
export function pageWindow(page, pages, size = 5) {
  let start = Math.max(1, page - Math.floor(size / 2));
  const end = Math.min(pages, start + size - 1);
  start = Math.max(1, end - size + 1);
  const out = [];
  for (let i = start; i <= end; i += 1) out.push(i);
  return out;
}
