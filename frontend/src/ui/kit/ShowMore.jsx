// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import SlantButton from './SlantButton';
import { showingText } from './text';

/** Result count, thin progress line and a slanted "Show more" button (hidden when everything is shown). */
export default function ShowMore({ shown, total, noun = 'cars', loading = false, onMore, label = 'Show more' }) {
  const pct = total > 0 ? Math.round((Math.min(shown, total) / total) * 100) : 0;
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-ink-muted" aria-live="polite">{showingText(shown, total, noun)}</p>
      <div className="h-px w-48 bg-line" role="progressbar" aria-label="Loaded results" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className="h-px bg-accent transition-[width] duration-300 ease-ae-out" style={{ width: `${pct}%` }} />
      </div>
      {shown < total && <SlantButton onClick={onMore} loading={loading}>{label}</SlantButton>}
    </div>
  );
}
