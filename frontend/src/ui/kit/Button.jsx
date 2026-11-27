// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import Spinner from './Spinner';

/*
 * Rectangular button. Variants: solid (accent fill), outline (ink border, fills ink on hover),
 * ghost (text only), line (small header CTA with thin border), onDark (thin white border on night), dark (ink fill).
 * Works as <button>, <a> or a router <Link> through `as`. `state` forces hover/focus for the /__ui gallery
 * (the forced set replaces the base classes, so Tailwind class order cannot hide it). To hide the button
 * responsively, wrap it: display utilities in className compete with the built-in inline-flex.
 */
const VARIANTS = {
  solid: {
    base: 'bg-accent text-white border border-accent',
    hover: 'hover:bg-accent-hover hover:border-accent-hover',
    forced: 'bg-accent-hover text-white border border-accent-hover',
  },
  outline: {
    base: 'bg-transparent text-ink border border-ink',
    hover: 'hover:bg-ink hover:text-white',
    forced: 'bg-ink text-white border border-ink',
  },
  ghost: {
    base: 'bg-transparent text-ink border border-transparent',
    hover: 'hover:bg-ink/5',
    forced: 'bg-ink/5 text-ink border border-transparent',
  },
  line: {
    base: 'bg-transparent text-ink border border-ink/40',
    hover: 'hover:border-ink hover:bg-ink/5',
    forced: 'bg-ink/5 text-ink border border-ink',
  },
  onDark: {
    base: 'bg-transparent text-white border border-white/50',
    hover: 'hover:border-white hover:bg-white/10',
    forced: 'bg-white/10 text-white border border-white',
  },
  dark: {
    base: 'bg-ink text-white border border-ink',
    hover: 'hover:bg-night-2',
    forced: 'bg-night-2 text-white border border-ink',
  },
};

const SIZES = {
  sm: 'min-h-[44px] px-4 text-xs',
  md: 'min-h-[44px] px-6 text-xs',
  lg: 'min-h-[52px] px-8 text-sm',
};

export default function Button({
  as: Component = 'button', variant = 'solid', size = 'md', loading = false, disabled = false,
  state, icon, iconRight, block = false, className = '', children, type, onClick, ...props
}) {
  const v = VARIANTS[variant] || VARIANTS.solid;
  const inactive = disabled || loading;
  const isButton = Component === 'button';
  return (
    <Component
      {...props}
      type={isButton ? type || 'button' : type}
      disabled={isButton ? inactive : undefined}
      aria-disabled={!isButton && inactive ? true : undefined}
      aria-busy={loading || undefined}
      onClick={inactive && !isButton ? (e) => e.preventDefault() : onClick}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-ae-sm font-semibold uppercase tracking-[0.12em]',
        'transition-colors duration-300 ease-ae-out select-none no-underline active:scale-[0.98]',
        SIZES[size], state === 'hover' ? v.forced : v.base, !inactive && v.hover,
        state === 'focus' && 'outline outline-2 outline-offset-2 outline-focus',
        inactive && 'cursor-not-allowed opacity-60', block && 'w-full', className,
      )}
    >
      {loading ? <Spinner /> : icon}
      <span>{loading ? 'Loading…' : children}</span>
      {!loading && iconRight}
    </Component>
  );
}
