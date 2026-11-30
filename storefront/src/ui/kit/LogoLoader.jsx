// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import { LogoMark } from './Logo';

/** Route/page loader: the shield gently pulsing (static with reduced motion) plus an accessible status. */
export default function LogoLoader({ label = 'Loading…', tone = 'light', compact = false, className = '' }) {
  return (
    <div role="status" className={cx('flex flex-col items-center justify-center gap-4', !compact && 'min-h-[40vh]', className)}>
      <span className="ae-logo-pulse"><LogoMark height={56} /></span>
      <span className={cx('ae-label', tone === 'dark' ? 'text-night-muted' : 'text-ink-muted')}>{label}</span>
    </div>
  );
}
