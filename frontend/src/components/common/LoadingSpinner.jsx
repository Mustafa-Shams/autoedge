import { Skeleton, Spinner } from "../../ui/kit";

/* LoadingSpinner (staff) — Phase 9a: skeleton rows (announced to screen readers). `inline` keeps a small spinner
 * line for places inside cards. Same props as before. */
export default function LoadingSpinner({ message = "Loading...", inline = false, rows = 4 }) {
  if (inline) {
    return <p role="status" className="flex items-center gap-2 py-6 text-sm text-ink-muted"><Spinner />{message}</p>;
  }
  return (
    <div role="status" aria-label={message} className="space-y-2 py-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-ae border border-line bg-surface p-4">
          <Skeleton className="h-4 w-1/4" /><Skeleton className="h-4 w-1/3" /><Skeleton className="ml-auto h-4 w-16" />
        </div>
      ))}
      <span className="sr-only">{message}</span>
    </div>
  );
}
