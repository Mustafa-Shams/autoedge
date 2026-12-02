import { Link } from 'react-router-dom';
import { Alert, EmptyState, Pagination, Select, Skeleton, cx } from '../../ui/kit';
import { formatPrice } from '../../utils/formatters';
import { formatAccountDateTime } from '../../utils/accountDates';

const STATEMENT_FILTERS = [
  { value: '', label: 'All transactions' },
  { value: 'Debit', label: 'Money out (debits)' },
  { value: 'Credit', label: 'Money in (credits)' },
];

// Only the car name inside the sentence is a link (to the receipt / purchase), plus "Deal #N".
const CAR_IN_TEXT = /\b(?:19|20)\d{2} [^()·—,]+?(?=\s*(?:\(|·|—|,|$))/;

function Description({ txn }) {
  const path = txn.sale_id ? `/account/purchases#sale-${txn.sale_id}`
    : txn.reservation_id ? `/account/receipts/reservation/${txn.reservation_id}`
      : txn.service_booking_id ? `/account/receipts/service/${txn.service_booking_id}` : null;
  const text = txn.description || txn.txn_type || '';
  const m = path ? CAR_IN_TEXT.exec(text) : null;
  return (
    <>
      {m ? (
        <>{text.slice(0, m.index)}<Link className="ae-link font-semibold" to={path}>{m[0]}</Link>{text.slice(m.index + m[0].length)}</>
      ) : text}
      {path && !m && <> <Link className="ae-link font-semibold" to={path}>View</Link></>}
      {txn.deal_id && <> · <Link className="ae-link font-semibold" to={`/account/deals/${txn.deal_id}`}>Deal #{txn.deal_id}</Link></>}
    </>
  );
}

/** "-$1,200.00" or "+$1,200.00" with the direction in words for screen readers (never colour alone). */
function Amount({ txn, className = '' }) {
  const debit = txn.direction === 'Debit';
  return (
    <span className={cx('ae-tabular whitespace-nowrap font-semibold', debit ? 'text-danger' : 'text-success', className)}>
      <span className="sr-only">{debit ? 'Money out ' : 'Money in '}</span>
      <span aria-hidden="true">{debit ? '-' : '+'}</span>{formatPrice(txn.amount)}
    </span>
  );
}

const DASH = <span className="text-ink-muted" aria-label="none">—</span>;

/**
 * BankStatement — the demo wallet statement on the Bank page (new UI kit and tokens only).
 * Table (date and reference, description with links, money out, money in, balance) from 1280px; one card per line
 * below that. States: loading (skeleton rows), could not load (Retry), empty, nothing matches the filter.
 * Filter (all / debits / credits) with the kit Select, paging with the kit Pagination.
 */
export default function BankStatement({
  transactions, loading, error, onRetry, filter, onFilter, page, pages, total, onPage,
}) {
  const filtered = Boolean(filter);
  return (
    <section aria-labelledby="statement-title" className="overflow-hidden rounded-ae border border-line bg-surface">
      <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <div>
          <h2 id="statement-title" className="ae-display text-2xl uppercase text-ink">Statement</h2>
          <p className="mt-1 text-sm text-ink-muted" aria-live="polite">
            {loading ? 'Loading transactions…' : error ? 'Statement unavailable' : `${total} transaction${total === 1 ? '' : 's'}`}
          </p>
        </div>
        <Select id="statement-filter" label="Show" value={filter} onChange={(e) => onFilter(e.target.value)}
          className="sm:w-60">
          {STATEMENT_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
        </Select>
      </div>

      {loading ? (
        <div role="status" aria-label="Loading transactions" className="space-y-3 p-4 sm:p-5">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
        </div>
      ) : error ? (
        <div className="p-4 sm:p-5">
          <Alert tone="error" actions={<button type="button" className="ae-link font-semibold" onClick={onRetry}>Retry</button>}>
            We could not load your statement. Check your connection and try again.
          </Alert>
        </div>
      ) : transactions.length === 0 ? (
        <EmptyState compact className="px-4 py-12"
          title={filtered ? 'Nothing matches this filter' : 'No transactions yet'}
          description={filtered ? 'Choose "All transactions" to see every line.' : 'Your statement appears here after your first payment or top-up.'} />
      ) : (
        <>
          {/* Table: 1280px and wider */}
          <div className="hidden xl:block">
            <table className="w-full table-fixed text-sm">
              <caption className="sr-only">Demo wallet statement, newest first</caption>
              <colgroup><col className="w-48" /><col /><col className="w-32" /><col className="w-32" /><col className="w-36" /></colgroup>
              <thead className="bg-paper-2">
                <tr className="text-left">
                  <th scope="col" className="ae-label px-4 py-3 text-ink-muted">Date · Reference</th>
                  <th scope="col" className="ae-label px-4 py-3 text-ink-muted">Description</th>
                  <th scope="col" className="ae-label px-4 py-3 text-right text-ink-muted">Money out</th>
                  <th scope="col" className="ae-label px-4 py-3 text-right text-ink-muted">Money in</th>
                  <th scope="col" className="ae-label px-4 py-3 text-right text-ink-muted">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {transactions.map((txn, i) => (
                  <tr key={txn.txn_id ?? i} className="align-top transition-colors hover:bg-ink/[0.02]">
                    <td className="px-4 py-3 text-ink-muted">
                      <span className="block whitespace-nowrap">{formatAccountDateTime(txn.created_at)}</span>
                      <span className="mt-0.5 block truncate font-mono text-xs" title={txn.reference_code}>{txn.reference_code}</span>
                    </td>
                    <td className="px-4 py-3 text-ink"><Description txn={txn} /></td>
                    <td className="px-4 py-3 text-right">{txn.direction === 'Debit' ? <Amount txn={txn} /> : DASH}</td>
                    <td className="px-4 py-3 text-right">{txn.direction !== 'Debit' ? <Amount txn={txn} /> : DASH}</td>
                    <td className="ae-tabular whitespace-nowrap px-4 py-3 text-right font-semibold text-ink">{formatPrice(txn.balance_after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards: under 1280px */}
          <ul className="divide-y divide-line xl:hidden" aria-label="Demo wallet statement, newest first">
            {transactions.map((txn, i) => (
              <li key={txn.txn_id ?? i} className="p-4 sm:px-5">
                <div className="flex items-start justify-between gap-4">
                  <p className="min-w-0 text-sm text-ink"><Description txn={txn} /></p>
                  <Amount txn={txn} className="shrink-0 text-sm" />
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-ink-muted">
                  <span>{formatAccountDateTime(txn.created_at)} · <span className="font-mono">{txn.reference_code}</span></span>
                  <span className="ae-tabular">Balance {formatPrice(txn.balance_after)}</span>
                </div>
              </li>
            ))}
          </ul>

          {pages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 sm:flex-row sm:px-5">
              <p className="ae-tabular text-xs text-ink-muted">Page {page} of {pages} · {total} transaction{total === 1 ? '' : 's'}</p>
              <Pagination page={page} pages={pages} onChange={onPage} />
            </div>
          )}
        </>
      )}
    </section>
  );
}
