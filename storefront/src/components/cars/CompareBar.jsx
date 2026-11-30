import { Link } from 'react-router-dom';
import useCompare from '../../hooks/useCompare';
import { Icons, SlantButton } from '../../ui/kit';

/**
 * CompareBar — sticky bar at the bottom listing up to 3 selected cars.
 * Shows "Compare now" and "Clear" buttons per spec 11.4.
 * Phase 6: light surface (the storefront pages are light), ink text, split "Compare now" (inactive until 2 cars),
 * outline "Clear". Keeps id="compare-bar": the car detail mobile action bar measures it and sits above it.
 */
export default function CompareBar() {
  const { compareIds, clear, count } = useCompare();

  if (count === 0) return null;

  return (
    <>
      {/* Spacer the height of the fixed bar so page content and the footer are never hidden behind it */}
      <div aria-hidden="true" className="h-24" />
      <div id="compare-bar" role="region" aria-label="Compare cars"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-line bg-paper shadow-ae-lift">
        <div className="ae-container flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Icons.Compare className="h-5 w-5 shrink-0 text-accent" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink" aria-live="polite">
                {count} car{count !== 1 ? 's' : ''} selected
              </p>
              <p className="text-xs text-ink-muted">
                {count < 2 ? `Select ${2 - count} more to compare` : `Up to ${3 - count} more`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <SlantButton variant="outline" arrow={false} onClick={clear}>Clear</SlantButton>
            <SlantButton as={Link} to={count >= 2 ? `/compare?ids=${compareIds.join(',')}` : '#'} disabled={count < 2}
              style={{ marginBottom: 0 }}>
              Compare now
            </SlantButton>
          </div>
        </div>
      </div>
    </>
  );
}
