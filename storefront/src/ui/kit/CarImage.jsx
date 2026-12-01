// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useState } from 'react';
import cx from './cx';
import { LogoMark } from './Logo';
import { HERO_MOBILE_MEDIA, PRESETS, blurUrl, presetSize, presetSrcSet, presetUrl } from './image';

/*
 * Car photo in a fixed box (docs/IMAGE_PIPELINE.md). `preset` names the delivery crop (image.js): Cloudinary photos
 * are cropped by the CDN to the box ratio (subject-aware), with a srcset, explicit width/height (no layout shift) and a
 * tiny blurred copy painted while the photo loads. Any other URL is shown as it is and cropped by the box
 * (object-fit: cover). `mobilePreset` adds a different crop below 640px (the 3:4 phone hero).
 * The box always paints the night gradient with a faint shield, so there is never a white gap or a broken-image icon:
 * no photo shows "No photo yet", a photo that fails to load shows "Photo unavailable" (the text is hidden in tiny
 * boxes; pass `emptyLabel={false}` to hide it or a string to change it). Size the box with className (an aspect ratio)
 * or pass `fill` to cover the positioned parent.
 */
export default function CarImage({
  src, alt = '', preset = 'card', mobilePreset, sizes, priority = false, markHeight = 72, fill = false,
  emptyLabel, className = '', imgClassName = '', children, ...imgProps
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const failed = Boolean(src) && failedSrc === src;
  const show = Boolean(src) && !failed;
  const { width, height } = presetSize(preset);
  const blur = blurUrl(src, preset);
  const label = emptyLabel === false || (emptyLabel === undefined && markHeight < 48) ? null
    : (typeof emptyLabel === 'string' ? emptyLabel : (failed ? 'Photo unavailable' : 'No photo yet'));
  const img = (
    <img
      {...imgProps}
      src={presetUrl(src, preset)}
      srcSet={presetSrcSet(src, preset)}
      sizes={sizes || PRESETS[preset].sizes}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      onError={() => setFailedSrc(src)}
      style={blur ? { backgroundImage: `url("${blur}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
      className={cx('absolute inset-0 h-full w-full object-cover', imgClassName)}
    />
  );
  const mobileSet = mobilePreset ? presetSrcSet(src, mobilePreset) : undefined;
  return (
    <div className={cx(fill ? 'absolute inset-0' : 'relative', 'overflow-hidden bg-gradient-to-b from-night-2 to-night', className)}>
      <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center gap-3 opacity-30">
        <LogoMark height={markHeight} />
      </div>
      {!show && label && (
        <span className="ae-label absolute inset-x-0 bottom-3 text-center text-[11px] text-night-muted">{label}</span>
      )}
      {show && (mobileSet ? (
        <picture>
          <source media={HERO_MOBILE_MEDIA} srcSet={mobileSet} sizes={PRESETS[mobilePreset].sizes} />
          {img}
        </picture>
      ) : img)}
      {children}
    </div>
  );
}
