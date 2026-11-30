/**
 * LoadingSpinner — loading state (Phase 8: skeleton rows in the kit style, same props).
 * Shows three skeleton cards (or a compact spinner line for size="sm") and announces the text to screen readers.
 */
import { Skeleton, Spinner } from '../../ui/kit';

export default function LoadingSpinner({
  text = 'Loading…',
  size = 'md',
  fullPage = false,
  className = '',
}) {
  if (size === 'sm') {
    return <p role="status" className={`flex items-center gap-2 py-4 text-sm text-ink-muted ${className}`}><Spinner />{text}</p>;
  }
  return (
    <div role="status" aria-label={text || 'Loading'} className={`space-y-3 ${fullPage ? 'py-10' : 'py-4'} ${className}`}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-4 rounded-ae border border-line p-4">
          <Skeleton className="h-14 w-20 shrink-0 rounded-ae-sm" />
          <div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-1/3" /></div>
        </div>
      ))}
      {text && <p className="sr-only">{text}</p>}
    </div>
  );
}
