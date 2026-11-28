// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useState } from 'react';
import cx from './cx';
import { LogoMark } from './Logo';
import { cloudImage, cloudSrcSet } from './image';

/*
 * Car photo with a permanent placeholder. The box always paints the night gradient with a faint shield, so there is
 * never a white empty area while the photo loads, when a car has no photo, or when the photo fails (onError shows
 * the same placeholder). Size the box with className (e.g. an aspect ratio) or pass `fill` to cover the positioned
 * parent (absolute inset-0). The photo covers the box.
 * Cloudinary URLs get a resized src and a srcset (image.js); other URLs are used as they are.
 */
export default function CarImage({
  src, alt = '', width = 800, widths = [400, 600, 800, 1200], sizes, srcWidth, priority = false,
  markHeight = 72, fill = false, className = '', imgClassName = '', children, ...imgProps
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const show = Boolean(src) && failedSrc !== src;
  return (
    <div className={cx(fill ? 'absolute inset-0' : 'relative', 'overflow-hidden bg-gradient-to-b from-night-2 to-night', className)}>
      <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center opacity-30">
        <LogoMark height={markHeight} />
      </div>
      {show && (
        <img
          {...imgProps}
          src={cloudImage(src, srcWidth || width)}
          srcSet={cloudSrcSet(src, widths)}
          sizes={sizes}
          alt={alt}
          width={width}
          height={Math.round((width * 3) / 4)}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          onError={() => setFailedSrc(src)}
          className={cx('absolute inset-0 h-full w-full object-cover', imgClassName)}
        />
      )}
      {children}
    </div>
  );
}
