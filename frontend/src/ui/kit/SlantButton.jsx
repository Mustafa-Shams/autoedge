// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import Spinner from './Spinner';
import { ChevronRight } from './icons';

/*
 * Slanted primary action (owner reference): red parallelogram with a separate thin green bar to its left.
 * At rest the green bar sits lower; on hover/focus it rises and the red drops slightly so they line up
 * (styles in ae-base.css). No arrow by default (`arrow` adds one). Rectangular Buttons stay plain.
 * Works as <button>, <a> or a router <Link>.
 */
export default function SlantButton({
  as: Component = 'button', loading = false, disabled = false, arrow = false, state,
  className = '', children, type, onClick, ...props
}) {
  const inactive = disabled || loading;
  const isButton = Component === 'button';
  return (
    <Component
      {...props}
      type={isButton ? type || 'button' : type}
      disabled={isButton ? inactive : undefined}
      aria-disabled={inactive ? true : undefined}
      aria-busy={loading || undefined}
      onClick={inactive && !isButton ? (e) => e.preventDefault() : onClick}
      className={cx('ae-slant text-xs font-semibold uppercase tracking-[0.14em]',
        (state === 'hover' || state === 'focus') && 'is-hover', state === 'focus' && 'outline outline-2 outline-offset-[3px] outline-focus', className)}
    >
      <span className="inline-flex items-center gap-2">
        {loading && <Spinner />}
        {loading ? 'Loading…' : children}
        {arrow && !loading && <ChevronRight className="ae-slant-arrow h-4 w-4" />}
      </span>
    </Component>
  );
}
