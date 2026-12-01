// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';

/** Grey placeholder block. Use `lines` for text, `aspect` for images, or className for any shape. */
export default function Skeleton({ lines, aspect, className = '' }) {
  if (lines) {
    return (
      <div className={cx('space-y-2', className)} aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <div key={i} className={cx('ae-skeleton h-3', i === lines - 1 && lines > 1 ? 'w-2/3' : 'w-full')} />
        ))}
      </div>
    );
  }
  return <div aria-hidden="true" className={cx('ae-skeleton', aspect && 'w-full', className)} style={aspect ? { aspectRatio: aspect } : undefined} />;
}

/** Skeleton with the same box as CarCard (16:9 photo, label, serif title, price, specs, button). */
export function SkeletonCard({ className = '' }) {
  return (
    <div className={cx('flex h-full flex-col overflow-hidden rounded-ae border border-line bg-surface', className)} aria-hidden="true">
      <Skeleton aspect="16 / 9" className="rounded-none" />
      <div className="flex flex-1 flex-col gap-2 p-5">
        <Skeleton className="h-3 w-1/4" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-3 w-2/3" />
        <div className="mt-auto pt-3"><Skeleton className="h-11 w-28" /></div>
      </div>
    </div>
  );
}
