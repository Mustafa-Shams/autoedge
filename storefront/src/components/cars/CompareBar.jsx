import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import useCompare from '../../hooks/useCompare';
import { Icons, SlantButton } from '../../ui/kit';
import { compareBarText, compareBarVisible, detailCarId } from './compareBarRules';
import CompareSuggestions from './CompareSuggestions';

/**
 * CompareBar — fixed bar at the bottom with the cars selected for comparison (spec 11.4), mounted once in the site
 * shell after the footer. It shows only where compareBarVisible() allows (cars list, car detail, compare page).
 * Its height is published as --ae-compare-bar-h, which pads the end of the page (the spacer below the footer), lifts
 * the car page's mobile action bar and the floating scroll-to-top button, so nothing is ever covered.
 * Keeps id="compare-bar".
 */
export default function CompareBar() {
  const { pathname } = useLocation();
  const { compareIds, clear, count, toggle } = useCompare();
  const bar = useRef(null);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const show = count > 0 && compareBarVisible(pathname);

  useEffect(() => {
    const root = document.documentElement;
    if (!show) {
      root.style.removeProperty('--ae-compare-bar-h');
      return undefined;
    }
    const measure = () => root.style.setProperty('--ae-compare-bar-h', `${bar.current?.offsetHeight || 0}px`);
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (observer && bar.current) observer.observe(bar.current);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      root.style.removeProperty('--ae-compare-bar-h');
    };
  }, [show]);

  if (!show) return null;
  const current = detailCarId(pathname);
  const { title, hint } = compareBarText(compareIds, current);
  const onComparePage = pathname.startsWith('/compare');
  // Suggestions are for the car on screen, or else the car selected last. Only offered: the customer taps Add.
  const baseId = current ?? Number(compareIds[compareIds.length - 1]);

  return (
    <>
      {/* Spacer the height of the fixed bar, so the end of the page (footer included) is never hidden behind it */}
      <div aria-hidden="true" data-testid="compare-bar-spacer" style={{ height: 'var(--ae-compare-bar-h, 6rem)' }} />
      <div ref={bar} id="compare-bar" role="region" aria-label="Compare cars"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-line bg-paper shadow-ae-lift">
        {open && (
          <div id={panelId} className="ae-container max-h-[45vh] overflow-y-auto border-b border-line py-4">
            <p className="ae-label mb-3 text-ink-muted">Similar cars to compare</p>
            <CompareSuggestions baseId={baseId} selectedIds={compareIds} onAdd={toggle} compact />
          </div>
        )}
        <div className="ae-container flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Icons.Compare className="h-5 w-5 shrink-0 text-accent" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink" aria-live="polite">{title}</p>
              <p className="text-xs text-ink-muted">{hint}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((v) => !v)}
              className="ae-link inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold">
              {open ? 'Hide similar cars' : 'Show similar cars'}
              <Icons.ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            <SlantButton variant="outline" arrow={false} onClick={clear}>Clear</SlantButton>
            {!onComparePage && (
              <SlantButton as={Link} to={count >= 2 ? `/compare?ids=${compareIds.join(',')}` : '#'} disabled={count < 2}
                style={{ marginBottom: 0 }}>
                Compare now
              </SlantButton>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
