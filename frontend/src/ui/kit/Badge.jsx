// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import { Alert, Check, Info } from './icons';

/* Status badge: semantic colour text on a 10% tint of itself. Never use `accent` for errors.
 * success/danger/info show an icon so the status never depends on colour alone (pass icon={false} to hide). */
const TONES = {
  neutral: 'text-ink-muted bg-ink/5 border-ink/10',
  accent: 'text-accent bg-accent/10 border-accent/20',
  success: 'text-success bg-success/10 border-success/20',
  warning: 'text-warning bg-warning/10 border-warning/20',
  danger: 'text-danger bg-danger/10 border-danger/20',
  info: 'text-info bg-info/10 border-info/20',
  dark: 'text-white bg-night/85 border-transparent',
};

const ICONS = { success: Check, danger: Alert, info: Info };

export default function Badge({ tone = 'neutral', icon = true, className = '', children, ...props }) {
  const Icon = icon ? ICONS[tone] : null;
  return (
    <span {...props} className={cx('inline-flex items-center gap-1 rounded-ae-sm border px-2 py-0.5',
      'text-[11px] font-semibold uppercase tracking-[0.08em]', TONES[tone] || TONES.neutral, className)}>
      {Icon && <Icon className="h-3 w-3 shrink-0" />}
      {children}
    </span>
  );
}
