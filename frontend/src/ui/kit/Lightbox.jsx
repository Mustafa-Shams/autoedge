// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { useRef, useState } from 'react';
import Dialog from './Dialog';
import IconButton from './IconButton';
import { ChevronLeft, ChevronRight, Close } from './icons';

/*
 * Full-screen image viewer: "n / N" counter, arrows, Left/Right keys, swipe on touch, Esc and backdrop close.
 * Focus is trapped (Dialog) and returns to the opener; pass `onClose(currentIndex)` to move focus elsewhere
 * (e.g. the matching thumbnail). Images: [{ src, srcSet?, alt }]. Render with `open`.
 */
export default function Lightbox({ open, images = [], index = 0, onIndexChange, onClose }) {
  if (!open || !images.length) return null;
  // Remount per opening so the starting image comes straight from props.
  return <Viewer key={index} images={images} index={index} onIndexChange={onIndexChange} onClose={onClose} />;
}

function Viewer({ images, index, onIndexChange, onClose }) {
  const [current, setCurrent] = useState(index);
  const touch = useRef(null);
  const go = (delta) => {
    const next = (current + delta + images.length) % images.length;
    setCurrent(next);
    onIndexChange?.(next);
  };
  const close = () => onClose?.(current);
  const image = images[current];
  return (
    <Dialog onClose={close} label="Image viewer">
      <div className="ae-fade-in flex h-full flex-col bg-night text-white"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
        }}>
        <div className="flex items-center justify-between px-4 py-3">
          <p className="ae-label ae-tabular text-night-muted" aria-live="polite">{current + 1} / {images.length}</p>
          <IconButton label="Close image viewer" tone="dark" onClick={close}><Close /></IconButton>
        </div>
        <div className="relative flex flex-1 items-center justify-center px-4 pb-6"
          onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touch.current === null || images.length < 2) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            touch.current = null;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          }}>
          <img key={image.src} src={image.src} srcSet={image.srcSet} sizes="100vw" alt={image.alt || ''}
            className="ae-fade-in max-h-full max-w-full select-none object-contain" draggable="false" />
          {images.length > 1 && (
            <>
              <IconButton label="Previous image" tone="accent" onClick={() => go(-1)} className="absolute left-4 top-1/2 -translate-y-1/2"><ChevronLeft /></IconButton>
              <IconButton label="Next image" tone="accent" onClick={() => go(1)} className="absolute right-4 top-1/2 -translate-y-1/2"><ChevronRight /></IconButton>
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
}
