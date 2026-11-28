// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import Spinner from './Spinner';
import { ChevronRight } from './icons';

/*
 * Slanted button (styles in ae-base.css). The container is skewed -12deg; the label and arrow stay upright.
 *   variant: primary (red body with green/white tricolour edge) | outline | onDark | ghost | white | split
 *   icon:    icon-only square (pass `label` for its accessible name)
 * Hover widens the green band, darkens the red and nudges the arrow; outline/onDark gain the tricolour edge on hover.
 * `split` keeps the owner's earlier image-reference style (separate green bar that rises on hover).
 * Works as <button>, <a> or a router <Link> via `as`. `state` forces hover/focus for the /__ui gallery.
 */
const VARIANT = {
  primary: '',
  outline: 'ae-slant--outline',
  onDark: 'ae-slant--on-dark',
  ghost: 'ae-slant--ghost',
  white: 'ae-slant--white',
};

export default function SlantButton({
  as: Component = 'button', variant = 'primary', icon, label, loading = false, disabled = false, arrow = true, state,
  className = '', children, type, onClick, ...props
}) {
  const inactive = disabled || loading;
  const isButton = Component === 'button';
  const split = variant === 'split';
  const base = split ? 'ae-split' : cx('ae-slant', VARIANT[variant] ?? '', icon && 'ae-slant--icon');
  const content = (
    <>
      {loading && <Spinner />}
      {icon && !loading ? icon : (loading ? 'Loading…' : children)}
      {arrow && !icon && !loading && !split && <ChevronRight className="ae-slant-arrow h-4 w-4" />}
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
