// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';

/**
 * StatCard: a KPI tile (staff dashboard). Label in small caps, the value in the serif display font with lining
 * numerals (never tabular figures on the serif font), an optional hint line and an icon. The icon is decorative;
 * the label carries the meaning. `tone` only colours the icon.
 */
const TONES = { default: 'text-ink', accent: 'text-accent', success: 'text-success', warning: 'text-warning', danger: 'text-danger', info: 'text-info' };

export default function StatCard({ label, value, hint, icon: Icon, tone = 'accent', className = '' }) {
  return (
    <div className={cx('flex items-start justify-between gap-4 rounded-ae border border-line bg-surface p-5', className)}>
      <div className="min-w-0">
        <p className="ae-label text-ink-muted">{label}</p>
        <p className="ae-display mt-2 break-words text-3xl leading-none text-ink" style={{ fontVariantNumeric: 'lining-nums' }}>{value}</p>
        {hint && <p className="mt-2 text-sm text-ink-muted">{hint}</p>}
      </div>
      {Icon && <Icon aria-hidden="true" className={cx('h-6 w-6 shrink-0', TONES[tone] || TONES.accent)} />}
    </div>
  );
}
