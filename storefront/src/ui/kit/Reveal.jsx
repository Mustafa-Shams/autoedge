// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useEffect, useRef, useState } from 'react';
import cx from './cx';

/*
 * Fade/slide a block up once when it enters the viewport (40px, ease-out).
 * Reduced motion: shown immediately (CSS). `delay` in ms staggers siblings.
 */
export default function Reveal({ as: Component = 'div', delay = 0, className = '', children, ...props }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') { setVisible(true); return undefined; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: '0px 0px -10% 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <Component ref={ref} {...props} className={cx('ae-reveal', visible && 'is-visible', className)}
      style={delay ? { transitionDelay: `${delay}ms`, ...props.style } : props.style}>
      {children}
    </Component>
  );
}
