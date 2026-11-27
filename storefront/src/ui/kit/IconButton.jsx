// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';

/*
 * Square icon button, 44px touch target. `label` is required (it becomes the accessible name).
 * Tones: ghost (transparent), accent (solid square, e.g. carousel arrows), dark (night square), light (on dark images).
 */
const TONES = {
  ghost: 'bg-transparent text-ink hover:bg-ink/5',
  accent: 'bg-accent text-white hover:bg-accent-hover',
  dark: 'bg-night text-white hover:bg-night-2',
  light: 'bg-surface/90 text-ink hover:bg-surface',
};

export default function IconButton({
  label, tone = 'ghost', pressed, as: Component = 'button', className = '', children, type, ...props
}) {
  const isButton = Component === 'button';
  return (
    <Component
      {...props}
      type={isButton ? type || 'button' : type}
      aria-label={label}
      title={props.title ?? label}
      aria-pressed={pressed}
      className={cx('inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-ae-sm transition-colors duration-150',
        'disabled:cursor-not-allowed disabled:opacity-40', TONES[tone] || TONES.ghost, className)}
    >
      {children}
    </Component>
  );
}
