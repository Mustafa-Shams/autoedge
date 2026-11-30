import { useState } from 'react';
import { cx } from '../../ui/kit';

/*
 * Staff photo with the initial-in-a-circle fallback (Phase 10 fixes): used when there is no photo AND when the photo
 * fails to load, so a broken-image icon never shows.
 */
export default function PersonPhoto({ src, name, alt = '', className = '', initialClassName = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  if (src && failedSrc !== src) {
    return <img src={src} alt={alt} onError={() => setFailedSrc(src)} className={cx('shrink-0 rounded-full object-cover', className)} />;
  }
  return (
    <span aria-hidden="true" className={cx('ae-display flex shrink-0 items-center justify-center rounded-full bg-night text-white', className, initialClassName)}>
      {name?.charAt(0)?.toUpperCase() || '?'}
    </span>
  );
}
