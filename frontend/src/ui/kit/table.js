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

/** Tables with more than four visible columns switch to a card list below 768px. */
export function usesCardList(columns, cardsBelow = 4) {
  return (columns || []).filter((c) => !c.hidden).length > cardsBelow;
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
