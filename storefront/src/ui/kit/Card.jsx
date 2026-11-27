// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';

/** White card with a hairline border. `interactive` adds the hover lift (and image zoom on `.ae-zoom`). */
export default function Card({ as: Component = 'div', interactive = false, tone = 'light', state, className = '', children, ...props }) {
  return (
    <Component
      {...props}
      className={cx('rounded-ae border',
        tone === 'dark' ? 'border-night-2 bg-night text-white' : 'border-line bg-surface text-ink shadow-ae-card',
        interactive && 'ae-lift', state === 'hover' && 'is-hover', className)}
    >
      {children}
    </Component>
  );
}
