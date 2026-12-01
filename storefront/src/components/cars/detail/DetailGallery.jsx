import { useRef, useState } from 'react';
import { CarImage, cx, Icons, IconButton, Lightbox, photoAlt, presetSrcSet, presetUrl } from '../../../ui/kit';

/**
 * DetailGallery — car detail photos (Phase 5). Large main photo (4:3, fixed, cross-fade between photos, zoom on hover
 * on desktop), arrows, counter and swipe; thumbnails below; the main photo opens the kit Lightbox (arrows, Esc, swipe,
 * focus trap). On close, focus goes to the thumbnail of the photo being viewed (or back to the main photo).
 * Photo credits and "Images are for illustration only." are kept from the old gallery (spec 11.4).
 * Every photo box keeps the night gradient + shield underneath (kit CarImage), so nothing is ever blank.
 * Crops: main photo "gallery" (4:3), thumbnails "thumb" (4:3, same order as the main photo), lightbox never cropped.
 */
/** Lightbox photos: the uncropped "lightbox" preset (c_limit), so the zoom always shows the whole photo. */
export function lightboxImages(images, vehicleName) {
  return images.map((img, i) => ({
    src: presetUrl(img.image_url, 'lightbox', 2400),
    srcSet: presetSrcSet(img.image_url, 'lightbox'),
    alt: photoAlt(vehicleName, i, images.length),
  }));
}

export default function DetailGallery({ images = [], vehicleName, outOfStock = false, onLightboxChange }) {
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const thumbs = useRef([]);
  const mainButton = useRef(null);
  const touch = useRef(null);
  const count = images.length;
  const go = (delta) => setActive((i) => (i + delta + count) % count);

  const openLightbox = () => { setLightbox(true); onLightboxChange?.(true); };
  const closeLightbox = (index) => {
    setLightbox(false);
    onLightboxChange?.(false);
    if (typeof index === 'number') setActive(index);
    // Dialog returns focus to the main photo first; then move it to the matching thumbnail.
    setTimeout(() => (thumbs.current[typeof index === 'number' ? index : active] || mainButton.current)?.focus({ preventScroll: true }), 0);
  };

  if (count === 0) {
    return (
      <div>
        <CarImage preset="gallery" className={cx('aspect-[4/3] w-full rounded-ae', outOfStock && 'grayscale')} markHeight={140} />
        <p className="mt-3 text-xs text-ink-muted">No photos of this car yet.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="ae-gallery-main relative aspect-[4/3] w-full overflow-hidden rounded-ae bg-night"
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touch.current === null || count < 2) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        }}>
        <button ref={mainButton} type="button" onClick={openLightbox} className="absolute inset-0 block h-full w-full cursor-zoom-in"
          aria-label={`Open photo ${active + 1} of ${count} of the ${vehicleName} in full screen`}>
          {images.map((img, i) => (
            <CarImage key={img.image_id ?? img.image_url} src={img.image_url} priority={i === 0}
              alt={i === active ? photoAlt(vehicleName, i, count) : ''}
              preset="gallery" markHeight={140} fill
              className={cx('ae-gallery-slide', i === active && 'is-active')}
              imgClassName={cx(outOfStock && 'grayscale')} />
          ))}
        </button>
        {outOfStock && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-night/55">
            <span className="ae-label text-white">Out of stock</span>
          </div>
        )}
        <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-ae-sm bg-night/75 px-2 py-1 text-xs text-white">
          <Icons.Zoom className="h-4 w-4" /><span className="ae-tabular">{active + 1} / {count}</span>
        </span>
        {count > 1 && (
          <>
            <IconButton label="Previous photo" tone="accent" onClick={() => go(-1)} className="absolute left-3 top-1/2 -translate-y-1/2"><Icons.ChevronLeft /></IconButton>
            <IconButton label="Next photo" tone="accent" onClick={() => go(1)} className="absolute right-3 top-1/2 -translate-y-1/2"><Icons.ChevronRight /></IconButton>
          </>
        )}
      </div>

      {count > 1 && (
        <ul className="ae-no-scrollbar mt-3 flex gap-2 overflow-x-auto" aria-label="Photos">
          {images.map((img, i) => (
            <li key={img.image_id ?? img.image_url} className="shrink-0">
              <button ref={(el) => { thumbs.current[i] = el; }} type="button" onClick={() => setActive(i)}
                aria-label={`Show photo ${i + 1} of ${count}`} aria-current={i === active ? 'true' : undefined}
                className={cx('block overflow-hidden rounded-ae-sm border-2 transition-colors',
                  i === active ? 'border-accent' : 'border-transparent hover:border-ink-muted')}>
                <CarImage src={img.image_url} preset="thumb" sizes="96px" markHeight={28}
                  className="aspect-[4/3] w-20 sm:w-24" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 space-y-0.5 text-xs text-ink-muted">
        {images.map((img, i) => (img.credit ? (
          <p key={img.image_id ?? i}>
            Photo {i + 1}:{' '}
            {img.source_url ? <a href={img.source_url} target="_blank" rel="noopener noreferrer" className="ae-link">{img.credit}</a> : img.credit}
          </p>
        ) : null))}
        <p className="italic">Images are for illustration only.</p>
      </div>

      <Lightbox open={lightbox} index={active} onClose={closeLightbox}
        images={lightboxImages(images, vehicleName)} />
    </div>
  );
}
