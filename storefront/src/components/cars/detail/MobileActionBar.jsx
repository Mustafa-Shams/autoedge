import { useEffect, useRef, useState } from 'react';
import useCompare from '../../../hooks/useCompare';
import { cx } from '../../../ui/kit';

const MOBILE = '(max-width: 1023.98px)';

/**
 * MobileActionBar — below lg, a sticky bottom bar with the price and the main action (Phase 5).
 * It sits above the compare bar when that is open, pads the bottom of the page by its own height (below the footer)
 * so it never covers the end of the page, lifts the floating scroll-to-top button (CSS variable --ae-float-offset), and slides away while a modal
 * or the lightbox is open (`hidden`).
 */
export default function MobileActionBar({ priceLabel, hidden, children }) {
  const ref = useRef(null);
  const { count } = useCompare();
  const [height, setHeight] = useState(0);
  const [compareHeight, setCompareHeight] = useState(0);

  useEffect(() => {
    const measure = () => {
      setHeight(ref.current?.offsetHeight || 0);
      setCompareHeight(document.getElementById('compare-bar')?.offsetHeight || 0);
    };
    const frame = requestAnimationFrame(measure);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (observer && ref.current) observer.observe(ref.current);
    window.addEventListener('resize', measure);
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, [count]);

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const mobile = window.matchMedia?.(MOBILE).matches;
      root.style.setProperty('--ae-float-offset', !hidden && mobile ? `${height}px` : '0px');
      document.body.style.paddingBottom = mobile ? `${height}px` : '';
    };
    apply();
    window.addEventListener('resize', apply);
    return () => {
      window.removeEventListener('resize', apply);
      root.style.removeProperty('--ae-float-offset');
      document.body.style.paddingBottom = '';
    };
  }, [height, hidden]);

  return (
    <>
      <div ref={ref} style={{ bottom: compareHeight }} aria-hidden={hidden || undefined} inert={hidden || undefined}
        className={cx('ae-bottom-bar fixed inset-x-0 z-30 border-t border-line bg-paper shadow-ae-lift lg:hidden', hidden && 'is-hidden')}>
        <div className="ae-container flex items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <p className="ae-label text-ink-muted">Price</p>
            <p className="ae-tabular truncate text-lg font-semibold text-ink">{priceLabel}</p>
          </div>
          <div className="shrink-0">{children}</div>
        </div>
      </div>
    </>
  );
}
