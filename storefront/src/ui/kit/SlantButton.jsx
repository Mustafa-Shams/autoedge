// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import Spinner from './Spinner';
import { ChevronRight } from './icons';

/*
 * Slanted button (styles in ae-base.css).
 *   variant: primary (default) = the owner's SPLIT style: red parallelogram with a separate green bar that rises on hover
 *            ('split' is an alias) | tricolour (skewed -12deg, green/white/red flag edge) | outline | onDark | ghost | white
 *   icon:    icon-only (pass `label` for its accessible name); works with every variant
 *   arrow:   split shows an arrow only when `arrow` is passed; the skewed variants show one unless `arrow={false}`
 * Text is never skewed. Works as <button>, <a> or a router <Link> via `as`. `state` forces hover/focus for the /__ui gallery.
 */
const VARIANT = {
  tricolour: '',
  outline: 'ae-slant--outline',
  onDark: 'ae-slant--on-dark',
  ghost: 'ae-slant--ghost',
  white: 'ae-slant--white',
};

export default function SlantButton({
  as: Component = 'button', variant = 'primary', icon, label, loading = false, loadingLabel = 'Loading…', disabled = false, arrow, state,
  className = '', children, type, onClick, ...props
}) {
  const inactive = disabled || loading;
  const isButton = Component === 'button';
  const split = variant === 'primary' || variant === 'split';
  const showArrow = !icon && !loading && (split ? arrow === true : arrow !== false);
  const base = split
    ? cx('ae-split', icon && 'ae-split--icon')
    : cx('ae-slant', VARIANT[variant] ?? '', icon && 'ae-slant--icon');
  const content = (
    <>
      {loading && <Spinner />}
      {icon && !loading ? icon : (loading ? loadingLabel : children)}
      {showArrow && <ChevronRight className={cx(split ? 'ae-split-arrow' : 'ae-slant-arrow', 'h-4 w-4')} />}
    </>
  );
  return (
    <Component
      {...props}
      type={isButton ? type || 'button' : type}
      disabled={isButton ? inactive : undefined}
      aria-disabled={inactive ? true : undefined}
      aria-busy={loading || undefined}
      aria-label={icon ? label : props['aria-label']}
      title={icon ? (props.title ?? label) : props.title}
      onClick={inactive && !isButton ? (e) => e.preventDefault() : onClick}
      className={cx(base, 'text-xs font-semibold uppercase tracking-[0.14em]',
        (state === 'hover' || (split && state === 'focus')) && 'is-hover', state === 'focus' && 'is-focus',
        split && state === 'focus' && 'outline outline-2 outline-offset-[3px] outline-focus', className)}
    >
      {split ? <span className="inline-flex items-center gap-2">{content}</span> : <span className="ae-slant-inner">{content}</span>}
    </Component>
  );
}
