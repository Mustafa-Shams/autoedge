import { useId } from "react";
import { cx } from "../../ui/kit";

/*
 * Panel (staff) — Phase 9b: a white card section with an optional serif h2 title (labels the section) and actions.
 */
export default function Panel({ title, actions, className = "", bodyClassName = "", children, as: Tag = "section" }) {
  const id = `p${useId().replace(/:/g, "")}`;
  return (
    <Tag aria-labelledby={title ? id : undefined} className={cx("rounded-ae border border-line bg-surface p-5 sm:p-6", className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 id={id} className="ae-display text-xl uppercase text-ink">{title}</h2>}
          {actions}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </Tag>
  );
}
