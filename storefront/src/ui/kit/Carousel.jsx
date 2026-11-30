// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { Children, useCallback, useEffect, useRef, useState } from 'react';
import cx from './cx';
import IconButton from './IconButton';
import { ChevronLeft, ChevronRight } from './icons';

/*
 * Horizontal scroll-snap carousel. Native swipe/drag scroll, accent square arrows, Left/Right keys when focused.
 * `itemClassName` sets slide widths, e.g. "w-[85%] sm:w-1/2 lg:w-1/3".
 */
export default function Carousel({ label, itemClassName = 'w-[85%] sm:w-1/2 lg:w-1/3', className = '', children }) {
  const track = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    update();
    const el = track.current;
    el?.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { el?.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [update]);

  const page = (dir) => {
    const el = track.current;
    const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el?.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: smooth ? 'smooth' : 'auto' });
  };

  return (
    <section aria-roledescription="carousel" aria-label={label} className={cx('relative', className)}>
      <div className="mb-4 flex justify-end gap-2">
        <IconButton label="Previous" tone="accent" onClick={() => page(-1)} disabled={edges.start}><ChevronLeft /></IconButton>
        <IconButton label="Next" tone="accent" onClick={() => page(1)} disabled={edges.end}><ChevronRight /></IconButton>
      </div>
      <div
        ref={track}
        tabIndex={0}
        role="group"
        aria-label={`${label} items`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); page(1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); page(-1); }
        }}
        className="ae-carousel-track -mx-2 flex overflow-x-auto pb-2"
      >
        {Children.map(children, (child, i) => (
          <div key={i} className={cx('shrink-0 px-2', itemClassName)} aria-roledescription="slide">{child}</div>
        ))}
      </div>
    </section>
  );
}
