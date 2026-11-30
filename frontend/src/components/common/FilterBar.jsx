import { Search } from "lucide-react";
import { cx } from "../../ui/kit";

/*
 * FilterBar (staff) — Phase 9a: a row of filters above a table: a search box (label for screen readers) and any
 * selects passed as children. Wraps on narrow screens.
 */
export function SearchField({ id, label, value, onChange, placeholder, className = "" }) {
  return (
    <div className={cx("relative min-w-0 flex-1 basis-64", className)}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
      <input id={id} type="search" value={value} onChange={onChange} placeholder={placeholder} className="input pl-9" />
    </div>
  );
}

export function FilterSelect({ id, label, value, onChange, children, className = "" }) {
  return (
    <div className={cx("min-w-0", className)}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <select id={id} value={value} onChange={onChange} className="input cursor-pointer pr-8">{children}</select>
    </div>
  );
}

export default function FilterBar({ children, className = "" }) {
  return <div role="search" className={cx("mb-4 flex flex-wrap items-center gap-3", className)}>{children}</div>;
}
