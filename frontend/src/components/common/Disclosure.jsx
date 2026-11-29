import { ChevronDown } from "lucide-react";
import { cx } from "../../ui/kit";

/*
 * Disclosure (staff) — Phase 9b: a native <details> in the kit look (same classes as the storefront purchase
 * terms): 44px summary with Show/Hide and a turning chevron, keyboard and screen-reader friendly by default.
 */
export default function Disclosure({ summary, children, className = "", defaultOpen = false }) {
  return (
    <details className={cx("ae-disclosure rounded-ae-sm border border-line bg-surface", className)} open={defaultOpen || undefined}>
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 px-3 text-sm font-semibold text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
        <span>{summary}</span>
        <span className="flex shrink-0 items-center gap-1 text-xs font-normal text-ink-muted">
          <span className="ae-disclosure-closed">Show</span><span className="ae-disclosure-open">Hide</span>
          <ChevronDown aria-hidden="true" className="ae-disclosure-chevron h-4 w-4 transition-transform" />
        </span>
      </summary>
      <div className="space-y-3 border-t border-line px-3 pb-3 pt-3">{children}</div>
    </details>
  );
}
