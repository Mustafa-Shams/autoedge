import { cx } from "../../ui/kit";
import { detailValue } from "./detailValue";

/*
 * DetailList (staff) — Phase 9a fixes: label/value rows on hairlines, two columns from sm. Empty values
 * (null, undefined, "") always show "—" so no row is ever blank. items: [{ label, value, tabular }].
 */
export default function DetailList({ items, className = "" }) {
  return (
    <dl className={cx("grid grid-cols-1 gap-x-8 sm:grid-cols-2", className)}>
      {items.map(({ label, value, tabular }) => (
        <div key={label} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 text-sm">
          <dt className="text-ink-muted">{label}</dt>
          <dd className={cx("text-right font-medium text-ink", tabular && "ae-tabular")}>{detailValue(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
