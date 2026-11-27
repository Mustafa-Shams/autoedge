// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import cx from './cx';
import { Alert, Check } from './icons';
import { stageStates } from './text';

/*
 * Horizontal (stacked on mobile) progress through deal stages, e.g. Shopping → Reserved → Awaiting pickup → Collected.
 * `ended` shows a terminal state that left the path (Cancelled, Expired, Refunded) instead of a current step.
 */
export default function StageTracker({ steps, current, ended, className = '' }) {
  const states = stageStates(steps, ended ? null : current);
  return (
    <div className={className}>
      <ol className="grid gap-3 sm:grid-flow-col sm:auto-cols-fr sm:gap-0" aria-label="Deal progress">
        {states.map(({ step, status }, i) => (
          <li key={step} className="relative flex items-center gap-3 sm:flex-col sm:items-start sm:pr-4"
            aria-current={status === 'current' ? 'step' : undefined}>
            <span className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ae-tabular',
              status === 'done' && 'border-accent bg-accent text-white',
              status === 'current' && 'border-accent bg-surface text-accent ring-4 ring-accent/15',
              status === 'upcoming' && 'border-line bg-surface text-ink-muted')}>
              {status === 'done' ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            {i < states.length - 1 && (
              <span aria-hidden="true" className={cx('absolute left-9 right-0 top-3.5 hidden h-px sm:block',
                status === 'done' ? 'bg-accent' : 'bg-line')} />
            )}
            <span className={cx('text-sm', status === 'current' ? 'font-semibold text-ink' : 'text-ink-muted')}>
              {step}<span className="sr-only">{status === 'done' ? ' (completed)' : status === 'current' ? ' (current)' : ''}</span>
            </span>
          </li>
        ))}
      </ol>
      {ended && (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-danger">
          <Alert className="h-4 w-4 shrink-0" />Deal ended: {ended}
        </p>
      )}
    </div>
  );
}
