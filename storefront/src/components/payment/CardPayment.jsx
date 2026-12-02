import { Link } from 'react-router-dom';
import useMyCard from '../../hooks/useMyCard';
import { Alert, CvvInput, DemoCard, Skeleton } from '../../ui/kit';
import { cardBlockedReason } from '../../utils/cardPayment';

/**
 * CardPayment — the "Pay with your card" block of every payment form (reservation, purchase, service fee).
 * Shows the customer's demo card (tap or press it to see the CVV on the back) and the CVV field. States: loading,
 * could not load (Retry), blocked (frozen, expired, locked with minutes left, unavailable), field error (declined).
 * `error` is a card error from utils/cardPayment (or a plain string for the field).
 */
export default function CardPayment({ cvv, onCvvChange, error, disabled = false, id = 'card-cvv' }) {
  const card = useMyCard();
  const fieldError = typeof error === 'string' ? error : (error?.field ? error.message : undefined);
  const alert = error && typeof error === 'object' && !error.field ? error : null;
  const blocked = cardBlockedReason(card.data);
  const frozen = alert?.code === 'frozen' || card.data?.status === 'Frozen';

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={`${id}-title`} className="ae-label text-ink-muted">Pay with your card</h3>
        <Link to="/account/bank#card" className="ae-link text-sm font-semibold">Your card</Link>
      </div>

      {card.isPending ? (
        <div role="status" aria-label="Loading your card" className="space-y-3">
          <Skeleton className="aspect-[1.586] w-full max-w-[300px] rounded-ae" />
          <Skeleton className="h-10 w-40" />
        </div>
      ) : card.isError ? (
        <Alert tone="error" actions={<button type="button" className="ae-link font-semibold" onClick={() => card.refetch()}>Retry</button>}>
          We could not load your card. Check your connection and try again.
        </Alert>
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <DemoCard size="compact" number={card.data.number_grouped} holder={card.data.holder} expiry={card.data.expiry}
            cvv={card.data.cvv} status={card.data.status} expired={card.data.expired} />
          <div className="min-w-0 flex-1 space-y-2">
            <CvvInput id={id} value={cvv} onValueChange={onCvvChange} error={fieldError}
              disabled={disabled || Boolean(blocked)} hint={fieldError ? undefined : 'Tap the card to see the CVV on its back.'} />
          </div>
        </div>
      )}

      {(alert || blocked) && (
        <Alert tone={alert?.code === 'unavailable' ? 'warning' : 'error'} title={frozen ? 'Card frozen' : undefined}
          actions={frozen ? <Link to="/account/bank#card" className="ae-link font-semibold">Go to your Bank page</Link> : undefined}>
          {alert?.message || blocked}
        </Alert>
      )}
    </section>
  );
}
