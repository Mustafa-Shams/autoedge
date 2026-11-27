// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import Spinner from './Spinner';
import { ChevronRight } from './icons';

/*
 * Slanted primary action: red parallelogram with an Italian-flag edge (green, white, red; styles in ae-base.css).
 * Hover widens the green band, darkens the red and nudges the chevron. Only this button carries the flag edge;
 * rectangular Buttons stay plain. Works as <button>, <a> or a router <Link>.
 */
export default function SlantButton({
  as: Component = 'button', loading = false, disabled = false, arrow = true, state,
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
        state === 'hover' && 'is-hover', state === 'focus' && 'outline outline-2 outline-offset-2 outline-focus', className)}
    >
      <span className="inline-flex items-center gap-2">
        {loading && <Spinner />}
        {loading ? 'Loading…' : children}
        {arrow && !loading && <ChevronRight className="ae-slant-arrow h-4 w-4" />}
      </span>
    </Component>
  );
}
