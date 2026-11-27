// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';

/** Small tracked uppercase label (eyebrows, spec labels, brand line on cards). */
export default function Tag({ as: Component = 'span', tone = 'muted', className = '', children, ...props }) {
  const color = tone === 'accent' ? 'text-accent' : tone === 'light' ? 'text-night-muted' : tone === 'onDark' ? 'text-accent-on-dark' : 'text-ink-muted';
  return <Component {...props} className={cx('ae-label', color, className)}>{children}</Component>;
}
