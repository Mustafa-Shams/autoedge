/**
 * PurchaseCheckout — buy a car from the demo wallet (Phase 8b: kit layout; money with two decimals).
 * Same quote/bank queries, trade-in choice, idempotency key and buyVehicle call as before.
 * Paid with the demo card: its CVV authorises the payment (docs/CARD_SYSTEM.md). A declined CVV shows on the CVV
 * field; a locked, frozen or expired card shows above it with what to do.
 */
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { buyVehicle, getBankSummary, getPurchaseQuote } from '../../api/storeApi';
import { getCustomer } from '../../store/authStore';
import { formatPrice } from '../../utils/formatters';
import CardPayment from '../../components/payment/CardPayment';
import { CARD_QUERY } from '../../hooks/useMyCard';
import { CVV_REQUIRED, cardPaymentError, isCvv } from '../../utils/cardPayment';
import BackButton from '../../components/common/BackButton';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Alert, Select, SlantButton } from '../../ui/kit';

export default function PurchaseCheckout() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const reservation = params.get('reservation');
  const navigate = useNavigate();
  const [cvv, setCvv] = useState('');
  const [cardError, setCardError] = useState(null);
  const queryClient = useQueryClient();
  const [trade, setTrade] = useState(params.get('trade') || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const customer = getCustomer()?.customer_id;
  const quote = useQuery({
    queryKey: ['checkout', customer, id, reservation, trade],
    queryFn: async () => {
      const [offer, bank] = await Promise.all([getPurchaseQuote(id, reservation, trade), getBankSummary()]);
      return { ...offer.data, balance: bank.data.balance };
    }, retry: false,
  });
  const offer = quote.data;

  async function pay(event) {
    event.preventDefault();
    if (busy) return;
    if (!isCvv(cvv)) {
      setCardError(CVV_REQUIRED);
      return;
    }
    setBusy(true);
    setError('');
    setCardError(null);
    const keyName = `purchase:${customer}:${id}:${offer.reservation_id || 0}:${trade}:${offer.charge}`;
    try {
      const key = sessionStorage.getItem(keyName) || crypto.randomUUID();
      sessionStorage.setItem(keyName, key);
      const { data } = await buyVehicle({ vehicle_id: Number(id), reservation_id: offer.reservation_id,
        trade_in_id: offer.trade_in_id, expected_price: offer.price, expected_charge: offer.charge, cvv, idempotency_key: key });
      sessionStorage.removeItem(keyName);
      navigate(`/account/purchases#sale-${data.sale_id}`, { replace: true });
    } catch (err) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail;
      const card = cardPaymentError(err);
      if (card) {
        setCardError(card);
        if (card.code === 'declined') setCvv('');
        queryClient.invalidateQueries({ queryKey: CARD_QUERY });
      } else {
        setError(typeof detail === 'string' && detail ? detail : 'Payment result unavailable. Check My purchases before retrying.');
        if (status === 409) quote.refetch();
      }
    } finally {
      setBusy(false);
    }
  }

  const short = offer && Number(offer.balance) < Number(offer.charge);
  const rows = offer ? [['Vehicle price', offer.price], ['Paid deposit', offer.deposit], ['Verified trade-in credit', offer.trade_in_credit]] : [];

  return (
    <section className="max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center gap-x-6">
        <BackButton fallback={`/cars/${id}`} label="Back to car" />
        <Link to="/account/purchases" className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold">My purchases</Link>
      </div>
      <header>
        <p className="ae-label text-ink-muted">Checkout</p>
        <h1 className="mt-2">Review purchase</h1>
      </header>

      {quote.isPending && <LoadingSpinner size="sm" text="Loading the current price and wallet balance…" />}
      {quote.isError && (
        <Alert tone="error" actions={(
          <span className="flex flex-wrap gap-4">
            <button type="button" className="ae-link font-semibold" onClick={() => quote.refetch()}>Retry</button>
            {trade && <button type="button" className="ae-link font-semibold" onClick={() => setTrade('')}>Remove trade-in</button>}
          </span>
        )}>
          {quote.error.response?.data?.detail || 'Checkout could not load.'}
        </Alert>
      )}

      {offer && !quote.isError && (
        <form onSubmit={pay} className="space-y-6 rounded-ae border border-line p-5 sm:p-8">
          <h2 className="ae-display text-2xl uppercase">{offer.vehicle}</h2>

          {offer.pending_trades?.map((t) => (
            <Alert key={t.id} tone="info">Trade-in #{t.id} · pending credit {formatPrice(t.value)}. Your balance updates after verified intake and selection.</Alert>
          ))}
          {offer.trade_ins?.length > 0 && (
            <Select id="checkout-trade" label="Trade-in" value={trade} onChange={(e) => setTrade(e.target.value)}>
              <option value="">Continue without trade-in</option>
              {offer.trade_ins.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </Select>
          )}

          {/* Totals */}
          <dl className="divide-y divide-line rounded-ae border border-line">
            {rows.map(([label, amount]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 px-4 py-3 text-sm">
                <dt className="text-ink-muted">{label}</dt><dd className="ae-tabular font-medium">{formatPrice(amount)}</dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-4 bg-ink/[0.03] px-4 py-3">
              <dt className="font-semibold">Pay now</dt><dd className="ae-tabular text-lg font-semibold">{formatPrice(offer.charge)}</dd>
            </div>
          </dl>

          {/* Pay from */}
          <div>
            <p className="ae-label text-ink-muted">Pay from</p>
            <div className="mt-2 flex items-center justify-between gap-4 rounded-ae bg-night p-4 text-white">
              <span>
                <span className="block text-sm font-semibold">AutoEdge Demo Bank · Demo wallet</span>
                <span className="block text-xs text-night-muted">Available balance</span>
              </span>
              <span className="ae-tabular text-xl font-semibold">{formatPrice(offer.balance)}</span>
            </div>
            {short && (
              <Alert tone="error" className="mt-3" actions={<Link className="ae-link font-semibold" to="/account/bank">Add funds to your demo wallet</Link>}>
                Not enough in your demo wallet: you need {formatPrice(offer.charge)}.
              </Alert>
            )}
          </div>

          <div className="space-y-2 text-sm text-ink-muted">
            <p>Collect at the showroom. Staff will verify the car’s VIN at handover.</p>
            <p>Cancellation before pickup requires manager approval. Your demo wallet receives 80% of the total paid, including your deposit; the showroom keeps a 20% cancellation fee.</p>
            {offer.trade_in_id && <p>Both parties must agree to return your trade-in. Its value is excluded from the cash and wallet refund.</p>}
            {Number(offer.excess_at_pickup) > 0 && <p>Separately agreed payment to you at pickup · <span className="ae-tabular">{formatPrice(offer.excess_at_pickup)}</span></p>}
          </div>

          <CardPayment id="checkout-purchase-cvv" cvv={cvv} error={cardError} disabled={busy}
            onCvvChange={(value) => { setCvv(value); if (cardError?.field || typeof cardError === 'string') setCardError(null); }} />

          {error && <Alert tone="error">{error}</Alert>}

          <SlantButton type="submit" loading={busy} loadingLabel="Processing…" disabled={busy || quote.isFetching || short}>
            {`Pay ${formatPrice(offer.charge)} and reserve pickup`}
          </SlantButton>
        </form>
      )}
    </section>
  );
}
