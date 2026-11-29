import { formatCurrency } from "../../utils/formatters";

/*
 * TotalsList (staff) — Phase 9b: the storefront checkout totals look (hairline rows, tabular sans money) ending in a
 * bold total row. rows: [{ label, amount, credit }] (credit rows show a minus sign); total: { label, amount }.
 */
export default function TotalsList({ rows, total, className = "" }) {
  return (
    <dl className={`divide-y divide-line rounded-ae border border-line ${className}`}>
      {rows.map(({ label, amount, credit }) => (
        <div key={label} className="flex items-baseline justify-between gap-4 px-4 py-3 text-sm">
          <dt className="text-ink-muted">{label}</dt>
          <dd className="ae-tabular font-medium text-ink">{credit ? `−${formatCurrency(amount)}` : formatCurrency(amount)}</dd>
        </div>
      ))}
      {total && (
        <div className="flex items-baseline justify-between gap-4 bg-ink/[0.03] px-4 py-3">
          <dt className="font-semibold text-ink">{total.label}</dt>
          <dd className="ae-tabular text-lg font-semibold text-ink">{formatCurrency(total.amount)}</dd>
        </div>
      )}
    </dl>
  );
}
