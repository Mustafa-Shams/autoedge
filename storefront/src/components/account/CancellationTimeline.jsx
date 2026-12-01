import { Icons, cx } from '../../ui/kit';
import { formatPrice } from '../../utils/formatters';
import { formatAccountDateTime } from '../../utils/accountDates';

/*
 * CancellationTimeline — the steps of a purchase cancellation request (Request sent, Under review, Approved or
 * Declined, Refund issued), from the receipt's `cancellation` field. Each step has an icon, a text state and a date,
 * so colour is never the only signal. Ordered list for screen readers; the current step has aria-current="step".
 */
const STATE = {
  done: { icon: Icons.Check, tone: 'bg-success text-white', text: 'Done' },
  approved: { icon: Icons.Check, tone: 'bg-success text-white', text: 'Approved' },
  declined: { icon: Icons.Close, tone: 'bg-danger text-white', text: 'Declined' },
  current: { icon: Icons.Clock, tone: 'bg-warning text-white', text: 'In progress' },
  todo: { icon: null, tone: 'border border-line bg-surface text-ink-muted', text: 'Not yet' },
  skipped: { icon: null, tone: 'border border-line bg-paper-2 text-ink-muted', text: 'Not applicable' },
};

export default function CancellationTimeline({ cancellation }) {
  if (!cancellation) return null;
  const heading = {
    under_review: 'Cancellation request under review',
    approved: 'Cancellation approved',
    declined: 'Cancellation declined',
  }[cancellation.status];
  return (
    <section aria-label="Cancellation request" className="rounded-ae border border-line p-4">
      <h3 className="text-sm font-semibold text-ink">{heading}</h3>
      <ol className="mt-3 grid gap-3 sm:grid-cols-4">
        {cancellation.steps.map((step) => {
          const state = STATE[step.state] || STATE.todo;
          const Icon = state.icon;
          return (
            <li key={step.key} className="flex items-start gap-3 sm:flex-col sm:gap-2"
              aria-current={step.state === 'current' ? 'step' : undefined}>
              <span aria-hidden="true" className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-full', state.tone)}>
                {Icon && <Icon className="h-4 w-4" />}
              </span>
              <span className="min-w-0 text-sm">
                <span className="block font-semibold text-ink">{step.label}</span>
                <span className="block text-ink-muted">
                  {state.text}{step.at ? ` · ${formatAccountDateTime(step.at)}` : ''}
                </span>
                {step.amount != null && <span className="ae-tabular block font-semibold text-ink">{formatPrice(step.amount)} to your demo wallet</span>}
                {step.key === 'refund' && step.state === 'skipped' && <span className="block text-ink-muted">The purchase stays active</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
