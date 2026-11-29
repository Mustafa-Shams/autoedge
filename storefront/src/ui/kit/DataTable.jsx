// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import { ChevronDown } from './icons';
import { ariaSort, nextSort, usesCardList } from './table';

/**
 * DataTable (staff): hairline rows, sticky header, row hover, right-aligned money, sortable headers (aria-sort),
 * keyboard-openable rows, and a card list below 768px when the table has more than four visible columns.
 *
 * columns: [{ key, label, align: 'left'|'right', width, render(row), sortable, primary, hidden, nowrap }]
 *   - `primary` marks the column used as the card title; money columns use align 'right' (tabular sans figures).
 * rows, rowKey(row), onRowClick(row), rowLabel(row) (accessible name for the row action),
 * sort {key, direction} + onSort(nextSort), caption (screen readers), footer (pagination etc.).
 */
export default function DataTable({
  columns, rows, rowKey = (r, i) => r.id ?? i, onRowClick, rowLabel, sort, onSort, caption, footer, cardsBelow = 4, className = '',
}) {
  const cols = columns.filter((c) => !c.hidden);
  const cards = usesCardList(cols, cardsBelow);
  const primary = cols.find((c) => c.primary) || cols[0];
  const cell = (col, row) => (col.render ? col.render(row) : row[col.key] ?? '—');
  const open = (row) => onRowClick && onRowClick(row);

  return (
    <div className={cx('overflow-hidden rounded-ae border border-line bg-surface', className)}>
      <div className={cx('max-h-[calc(100dvh-14rem)] min-h-0 overflow-auto', cards && 'hidden md:block')}>
        <table className="w-full border-collapse text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="sticky top-0 z-10 bg-surface shadow-[inset_0_-1px_0_rgb(var(--ae-line-rgb))]">
            <tr>
              {cols.map((col) => (
                <th key={col.key} scope="col" aria-sort={col.sortable ? ariaSort(sort, col.key) : undefined}
                  style={col.width ? { width: col.width } : undefined}
                  className={cx('ae-label whitespace-nowrap px-4 py-3 font-semibold text-ink-muted', col.align === 'right' ? 'text-right' : 'text-left')}>
                  {col.sortable && onSort ? (
                    <button type="button" onClick={() => onSort(nextSort(sort, col.key))}
                      className={cx('inline-flex min-h-[32px] items-center gap-1 uppercase hover:text-ink', col.align === 'right' && 'flex-row-reverse')}>
                      {col.label}
                      <ChevronDown aria-hidden="true" className={cx('h-3.5 w-3.5 transition-transform',
                        sort?.key === col.key ? 'text-accent' : 'opacity-30', sort?.key === col.key && sort.direction === 'asc' && 'rotate-180')} />
                    </button>
                  ) : col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={rowKey(row, i)}
                onClick={onRowClick ? () => open(row) : undefined}
                onKeyDown={onRowClick ? (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) open(row); } : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                aria-label={onRowClick && rowLabel ? rowLabel(row) : undefined}
                className={cx('border-t border-line transition-colors first:border-t-0',
                  onRowClick && 'cursor-pointer hover:bg-ink/[0.03] focus-visible:bg-ink/[0.03] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus')}>
                {cols.map((col) => (
                  <td key={col.key} className={cx('px-4 py-3 align-middle text-ink', col.align === 'right' && 'ae-tabular text-right',
                    col.nowrap && 'whitespace-nowrap')}>
                    {cell(col, row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {cards && (
        <ul className="divide-y divide-line md:hidden" aria-label={caption}>
          {rows.map((row, i) => (
            <li key={rowKey(row, i)} className="p-4">
              {onRowClick ? (
                <button type="button" onClick={() => open(row)} aria-label={rowLabel ? rowLabel(row) : undefined}
                  className="block w-full text-left font-semibold text-ink hover:text-accent">{cell(primary, row)}</button>
              ) : <div className="font-semibold text-ink">{cell(primary, row)}</div>}
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {cols.filter((c) => c !== primary).map((col) => (
                  <div key={col.key} className="min-w-0">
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
