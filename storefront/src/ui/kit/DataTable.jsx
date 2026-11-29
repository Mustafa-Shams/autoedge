// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import cx from './cx';
import { ChevronDown, ChevronRight } from './icons';
import { ariaSort, nextSort, tableLayout } from './table';

/**
 * DataTable (staff): hairline rows, a header that sticks below `--ae-sticky-top` while the PAGE scrolls (no inner
 * scroll area), row hover, right-aligned money, sortable headers (aria-sort; the
 * sort icon always sits right after the label), keyboard-openable rows with a visible "View" marker, and a card list
 * when the CONTAINER (not the screen) is narrower than `minTableWidth` — never a half-cut table.
 *
 * columns: [{ key, label, align: 'left'|'right', width, render(row), sortable, primary, hidden, hideNarrow, nowrap, wide }]
 *   - `wide` columns take the full card width in the card list (forms, action groups).
 *   - `primary` marks the column used as the card title; money columns use align 'right' (tabular sans figures).
 *   - `hideNarrow` columns are dropped while the container is narrower than `narrowWidth` (table mode only).
 * rows, rowKey(row), onRowClick(row), rowLabel(row) (accessible name for the row action),
 * sort {key, direction} + onSort(nextSort), caption (screen readers), footer (pagination etc.),
 * minTableWidth (default 768 for more than four columns, else 0), narrowWidth (default minTableWidth + 240).
 * If the container is narrower than the table's narrowest possible width, it shows the card list instead.
 */
export default function DataTable({
  columns, rows, rowKey = (r, i) => r.id ?? i, onRowClick, rowLabel, sort, onSort, caption, footer,
  minTableWidth, narrowWidth, className = '',
}) {
  const wrap = useRef(null);
  const [width, setWidth] = useState(() => (typeof window === 'undefined' ? 1200 : window.innerWidth));
  useLayoutEffect(() => {
    const node = wrap.current;
    if (!node) return undefined;
    const measure = () => setWidth(node.clientWidth);
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(node);
    return () => observer?.disconnect();
  }, []);

  // Safety net: in table mode, measure the table's narrowest possible width (min-content) for the current rows and
  // columns; whenever the container is narrower than that, show the card list instead of a sideways scroll.
  // Not sticky: once the container is wide enough again, the table returns. A measurement only counts for the column
  // set it was taken with (hide-when-narrow columns change it), so a new set is measured as a table first.
  // Web fonts change text widths, so a measurement taken before they load is measured again afterwards.
  const tableRef = useRef(null);
  const [fonts, setFonts] = useState(0);
  useEffect(() => {
    let live = true;
    document.fonts?.ready?.then(() => { if (live) setFonts(1); });
    return () => { live = false; };
  }, []);
  const [needed, setNeeded] = useState({ key: '', rows: null, fonts: -1, min: 0 });
  const layout = tableLayout(columns, width, { minTableWidth, narrowWidth });
  const { cols } = layout;
  const colsKey = cols.map((c) => c.key).join('|');
  const measured = needed.key === colsKey && needed.rows === rows && needed.fonts === fonts;
  const cards = layout.cards || (measured && width < needed.min);
  useLayoutEffect(() => {
    const table = tableRef.current;
    if (cards || !table) return;
    table.style.width = 'min-content';
    const min = Math.ceil(table.getBoundingClientRect().width);
    table.style.width = '';
    setNeeded((prev) => (prev.key === colsKey && prev.rows === rows && prev.fonts === fonts && prev.min === min ? prev : { key: colsKey, rows, fonts, min }));
  }, [cards, rows, colsKey, fonts]);
  const primary = cols.find((c) => c.primary) || cols[0];
  const cell = (col, row) => (col.render ? col.render(row) : row[col.key] ?? '—');
  const open = (row) => onRowClick && onRowClick(row);

  return (
    <div ref={wrap} className={cx('overflow-clip rounded-ae border border-line bg-surface', className)} data-layout={cards ? 'cards' : 'table'}>
      {!cards && (
        <div data-table-scroll="">
          <table ref={tableRef} className="w-full border-collapse text-sm">
            {caption && <caption className="sr-only">{caption}</caption>}
            <thead className="sticky top-[var(--ae-sticky-top,0px)] z-10 bg-surface shadow-[inset_0_-1px_0_rgb(var(--ae-line-rgb))]">
              <tr>
                {cols.map((col) => (
                  <th key={col.key} scope="col" aria-sort={col.sortable ? ariaSort(sort, col.key) : undefined}
                    style={col.width ? { width: col.width } : undefined}
                    className={cx('ae-label whitespace-nowrap px-4 py-3 font-semibold text-ink-muted', col.align === 'right' ? 'text-right' : 'text-left')}>
                    {col.sortable && onSort ? (
                      <button type="button" onClick={() => onSort(nextSort(sort, col.key))}
                        className="inline-flex min-h-[32px] items-center gap-1 uppercase hover:text-ink">
                        {col.label}
                        <ChevronDown aria-hidden="true" className={cx('h-3.5 w-3.5 shrink-0 transition-transform',
                          sort?.key === col.key ? 'text-accent' : 'opacity-30', sort?.key === col.key && sort.direction === 'asc' && 'rotate-180')} />
                      </button>
                    ) : col.label}
                  </th>
                ))}
                {onRowClick && <th scope="col" className="w-16 px-4 py-3"><span className="sr-only">Open</span></th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={rowKey(row, i)}
                  onClick={onRowClick ? () => open(row) : undefined}
                  onKeyDown={onRowClick ? (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) open(row); } : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  aria-label={onRowClick && rowLabel ? rowLabel(row) : undefined}
                  className={cx('group border-t border-line transition-colors first:border-t-0',
                    onRowClick && 'cursor-pointer hover:bg-ink/[0.03] focus-visible:bg-ink/[0.03] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus')}>
                  {cols.map((col) => (
                    <td key={col.key} className={cx('px-4 py-3 align-middle text-ink', col.align === 'right' && 'ae-tabular text-right',
                      col.nowrap && 'whitespace-nowrap')}>
                      {cell(col, row)}
                    </td>
                  ))}
                  {onRowClick && (
                    <td className="whitespace-nowrap px-4 py-3 text-right align-middle">
                      <span aria-hidden="true" className="inline-flex items-center gap-0.5 text-sm font-semibold text-ink-muted group-hover:text-accent">
                        View<ChevronRight className="h-4 w-4" />
                      </span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {cards && (
        <ul className="divide-y divide-line" aria-label={caption}>
          {rows.map((row, i) => (
            <li key={rowKey(row, i)} className="p-4">
              {onRowClick ? (
                <button type="button" onClick={() => open(row)} aria-label={rowLabel ? rowLabel(row) : undefined}
                  className="flex w-full items-start justify-between gap-3 text-left font-semibold text-ink hover:text-accent">
                  <span className="min-w-0">{cell(primary, row)}</span>
                  <span aria-hidden="true" className="inline-flex shrink-0 items-center gap-0.5 text-sm text-ink-muted">View<ChevronRight className="h-4 w-4" /></span>
                </button>
              ) : <div className="font-semibold text-ink">{cell(primary, row)}</div>}
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
                {tableLayout(columns, Infinity).cols.filter((c) => c.key !== primary.key).map((col) => (
                  <div key={col.key} className={cx('min-w-0', col.wide && 'col-span-2 sm:col-span-4')}>
                    <dt className="ae-label text-ink-muted">{col.label}</dt>
                    <dd className={cx('mt-0.5 break-words text-ink', col.align === 'right' && 'ae-tabular')}
                      onClick={(e) => e.stopPropagation()}>{cell(col, row)}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      )}

      {footer && <div className="border-t border-line px-4 py-3">{footer}</div>}
    </div>
  );
}
