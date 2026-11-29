import { cx } from "../../ui/kit";

/*
 * PageHeader (staff) — Phase 9a: the page's single h1 (serif, lining numerals), an optional eyebrow and description,
 * and actions on the right (wrap under the title on narrow screens).
 */
export default function PageHeader({ title, eyebrow, description, actions, back, className = "" }) {
  return (
    <div className={cx("mb-6", className)}>
      {back}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1 basis-72">
          {eyebrow && <p className="ae-label text-ink-muted">{eyebrow}</p>}
          <h1 className="ae-display ae-staff-title mt-1 break-words text-ink">{title}</h1>
          {description && <p className="mt-2 max-w-2xl text-sm text-ink-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
    </div>
  );
}
