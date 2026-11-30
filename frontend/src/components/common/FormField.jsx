import { AlertTriangle } from "lucide-react";
import { cx } from "../../ui/kit";

/*
 * FormField (staff) — Phase 9b: the Vehicle form field for every staff form. The label wraps its control (so it is
 * associated), a red "*" plus "(required)" for screen readers marks required fields, an optional hint sits under
 * the control, and an error shows an icon with text under the field.
 */
export default function FormField({ label, error, required = false, hint, className = "", children }) {
  return (
    <div className={className}>
      <label className="block">
        <span className="ae-label mb-1.5 block text-ink-muted">
          {label}
          {required && <><span aria-hidden="true" className="ml-0.5 text-accent">*</span><span className="sr-only"> (required)</span></>}
        </span>
        {children}
      </label>
      {hint && !error && <p className="mt-1.5 text-sm text-ink-muted">{hint}</p>}
      {error && (
        <p className={cx("mt-1.5 flex items-center gap-1.5 text-sm text-danger")} role="alert">
          <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />{error}
        </p>
      )}
    </div>
  );
}
