import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as storeApi from '../../api/storeApi';
import useMyCard, { CARD_QUERY } from '../../hooks/useMyCard';
import { Alert, DemoCard, Skeleton, SlantButton } from '../../ui/kit';
import { formatPrice } from '../../utils/formatters';
import { cardBlockedReason } from '../../utils/cardPayment';

/**
 * MyCardPanel — the Bank page's card section (docs/CARD_SYSTEM.md): the flip card (tap or press it for the CVV),
 * the balance, what the CVV is for, and Freeze / Unfreeze. States: loading, error (Retry), frozen, locked, saving.
 */
export default function MyCardPanel({ balance, accountMasked }) {
  const card = useMyCard();
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState('');

  const toggleFreeze = async () => {
    const freezing = card.data.status !== 'Frozen';
    setSaving(true);
    setFailed('');
    setMessage('');
    try {
      const { data } = await (freezing ? storeApi.freezeCard() : storeApi.unfreezeCard());
      queryClient.setQueryData(CARD_QUERY, (old) => ({ ...old, ...data, cvv: old?.cvv ?? data.cvv }));
      setMessage(freezing ? 'Card frozen. Card payments are refused until you unfreeze it.' : 'Card unfrozen. You can pay with it again.');
    } catch {
      setFailed(freezing ? 'We could not freeze your card. Please try again.' : 'We could not unfreeze your card. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (card.isPending) {
    return (
      <div role="status" aria-label="Loading your card" className="grid gap-6 md:grid-cols-2">
        <Skeleton className="aspect-[1.586] w-full max-w-[380px] rounded-ae" />
        <Skeleton lines={4} />
      </div>
    );
  }
  if (card.isError) {
    return (
      <Alert tone="error" actions={<button type="button" className="ae-link font-semibold" onClick={() => card.refetch()}>Retry</button>}>
        We could not load your card. Check your connection and try again.
      </Alert>
    );
  }

  const data = card.data;
  const frozen = data.status === 'Frozen';
  const blocked = cardBlockedReason(data);
  return (
    <div className="grid items-start gap-6 md:grid-cols-2">
      <div className="space-y-2">
        <DemoCard number={data.number_grouped} holder={data.holder} expiry={data.expiry} cvv={data.cvv}
          status={data.status} expired={data.expired} />
        <p className="text-sm text-ink-muted">Tap or press the card to see its CVV on the back.</p>
      </div>

      <div className="space-y-4 rounded-ae border border-line bg-surface p-5 text-sm text-ink-muted">
        <div className="flex items-baseline justify-between gap-4">
          <span>
            <span className="ae-label block text-ink-muted">Available balance</span>
            {accountMasked && <span className="ae-tabular block text-xs">Account {accountMasked}</span>}
          </span>
          <span className="ae-tabular text-2xl font-semibold text-ink">{formatPrice(balance)}</span>
        </div>
        <div>
          <h2 className="text-base font-semibold text-ink">Paying with your card</h2>
          <p className="mt-1">You type the card&apos;s 3-digit CVV to approve a reservation deposit, a car purchase or a service booking fee. Top-ups do not need it.</p>
          <p className="mt-1">5 wrong CVVs within 15 minutes pause card payments for 15 minutes.</p>
        </div>
        {blocked && !frozen && <Alert tone="warning">{blocked}</Alert>}
        <div className="flex flex-wrap items-center gap-3">
          <SlantButton variant={frozen ? 'primary' : 'outline'} arrow={false} loading={saving}
            loadingLabel={frozen ? 'Unfreezing…' : 'Freezing…'} onClick={toggleFreeze} disabled={saving}>
            {frozen ? 'Unfreeze card' : 'Freeze card'}
          </SlantButton>
          <span className="text-xs">{frozen ? 'Frozen: card payments are refused.' : 'Freeze it to stop card payments at any time.'}</span>
        </div>
        <p role="status" aria-live="polite" className={message ? 'font-semibold text-success' : 'sr-only'}>{message}</p>
        {failed && <Alert tone="error">{failed}</Alert>}
      </div>
    </div>
  );
}
