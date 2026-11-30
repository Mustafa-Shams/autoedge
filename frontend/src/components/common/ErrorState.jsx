import { Alert } from "../../ui/kit";

/* ErrorState (staff) — Phase 9a: an error Alert (icon + text) with a Retry action. Shown instead of the content
 * (never together with an empty state). */
export default function ErrorState({ message = "This could not load.", onRetry, className = "" }) {
  return (
    <Alert tone="error" className={className}
      actions={onRetry ? <button type="button" className="ae-link font-semibold" onClick={onRetry}>Retry</button> : undefined}>
      {message}
    </Alert>
  );
}
