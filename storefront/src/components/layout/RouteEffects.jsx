import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { Icons, SlantButton } from '../../ui/kit';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * On each route change: a slim progress bar at the top, a quick fade of the page content (no remount, so
 * page state is kept), and scroll to top for new navigations (Back/Forward keep the browser's restoration).
 */
export function RouteTransition({ mainRef }) {
  const { pathname, hash } = useLocation();
  const navType = useNavigationType();
  const bar = useRef(null);
  const last = useRef(null);

  useEffect(() => {
    // Only a real route change counts. Query-string updates (catalog filters, pages) keep the path, and the
    // navigation type alone changing (POP on first load -> REPLACE on the first filter change) must not reset scroll.
    const key = pathname + hash;
    const previous = last.current;
    last.current = key;
    if (previous === null || previous === key) return undefined;
    if (navType !== 'POP' && !hash) window.scrollTo(0, 0);
    const el = bar.current;
    const timers = [];
    if (el) {
      el.style.transition = 'none';
      el.style.opacity = '1';
      el.style.width = '0%';
      timers.push(requestAnimationFrame(() => {
        el.style.transition = '';
        el.style.width = '70%';
      }));
      timers.push(setTimeout(() => { el.style.width = '100%'; el.style.opacity = '0'; }, 320));
    }
    if (mainRef.current && !reducedMotion() && mainRef.current.animate) {
      mainRef.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
    }
    return () => timers.forEach((t) => { cancelAnimationFrame(t); clearTimeout(t); });
  }, [pathname, hash, navType, mainRef]);

  return <div ref={bar} className="ae-progress" style={{ width: '0%', opacity: 0 }} aria-hidden="true" />;
}

/**
 * Floating "back to top" button after scrolling; sits above the compare bar and the mobile action bar and hides while
 * the footer's own "Scroll to the top" button is on screen, so it never covers footer text.
 */
export function ScrollTopButton() {
  const [scrolled, setScrolled] = useState(false);
  const [footerInView, setFooterInView] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 800);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    const target = document.getElementById('footer-scroll-top');
    if (!target || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => setFooterInView(entry.isIntersecting), { rootMargin: '0px 0px 80px 0px' });
    observer.observe(target);
    return () => observer.disconnect();
  }, [pathname]);
  if (!scrolled || footerInView) return null;
  // Sits 24px above whatever is fixed at the bottom: the compare bar (--ae-compare-bar-h, set only while it shows)
  // plus the car page's mobile action bar (--ae-float-offset), so it never overlaps either at any width.
  return (
    <span className="ae-fade-in fixed right-5 z-30 sm:right-7"
      style={{ bottom: 'calc(var(--ae-compare-bar-h, 0px) + var(--ae-float-offset, 0px) + 1.5rem)' }}>
      <SlantButton icon={<Icons.ArrowUp className="h-5 w-5" />} label="Scroll to the top" className="drop-shadow-lg"
        onClick={() => window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })} />
    </span>
  );
}
