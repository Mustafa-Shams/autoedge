/**
 * PurchasesPage — the customer's purchases (Phase 8b: kit cards). Each card is also the purchase detail
 * (/account/purchases#sale-N scrolls to it and outlines it). Same query, actions (message, cancellation request)
 * and texts as before; money is shown with two decimals (money flow).
 */
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getPurchases, openPurchaseConversation, requestPurchaseCancellation } from '../../api/storeApi';
import { getCustomer } from '../../store/authStore';
import { formatPrice } from '../../utils/formatters';
import BackButton from '../../components/common/BackButton';
import CancellationTimeline from '../../components/account/CancellationTimeline';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatAccountDateTime, formatPurchaseDate } from '../../utils/accountDates';
import { Alert, Badge, Icons, SlantButton, cx } from '../../ui/kit';

const stageTone = (s) => (s.stage === 'Collected' || s.stage === 'Completed' ? 'success' : s.refund_requested ? 'warning' : 'info');

export default function PurchasesPage() {
  const purchases = useQuery({ queryKey: ['purchases', getCustomer()?.customer_id], queryFn: async () => (await getPurchases()).data });
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null);
  const navigate = useNavigate();
  const { hash } = useLocation();
  const focused = /^#sale-\d+$/.test(hash) ? hash.slice(1) : null;
  useEffect(() => {
    if (purchases.data && focused) {
      document.getElementById(focused)?.scrollIntoView({ block: 'start' });
    }
  }, [purchases.data, focused]);
  async function act(sale, action) {
    setPending(sale.sale_id);
    setError('');
    try {
      if (action === 'message') {
        const { data } = await openPurchaseConversation(sale.sale_id);
        navigate(`/account/enquiries/${data.enquiry_id}`);
      } else {
        await requestPurchaseCancellation(sale.sale_id, Boolean(sale.trade_in_id));
        await purchases.refetch();
      }
    }
    catch (err) { setError(err.response?.data?.detail || 'Request failed. Try again.'); }
    finally { setPending(null); }
  }

  return (
    <section className="space-y-6">
      <BackButton fallback="/account" label="Back to Account" />
      <header>
        <p className="ae-label text-ink-muted">My account</p>
        <h1 className="mt-2">My purchases</h1>
      </header>
      {purchases.isPending && <LoadingSpinner text="Loading receipts…" />}
      {purchases.isError && (
        <Alert tone="error" actions={<button type="button" className="ae-link font-semibold" onClick={() => purchases.refetch()}>Retry</button>}>
          Receipts could not load.
        </Alert>
      )}
      {error && <Alert tone="error">{error}</Alert>}
      {purchases.data?.length === 0 && (
        <EmptyState title="No purchases yet" description="Your completed purchases will appear here." actionLabel="Browse vehicles" actionTo="/cars" />
      )}
      {purchases.data?.map((s) => {
        const stage = s.stage === 'Awaiting pickup' && s.refund_if_cancelled == null ? 'Awaiting payment verification' : s.stage;
        const rows = [['Price', s.price], ['Discount', s.discount], ['Deposit applied', s.deposit], ['Trade-in credit', s.trade_in_credit],
          ['Wallet payment', s.wallet_charge], ...(s.refund_amount !== null ? [['Wallet refund', s.refund_amount]] : [])];
        return (
          <article key={s.sale_id} id={`sale-${s.sale_id}`}
            className={cx('scroll-mt-32 rounded-ae border p-5 sm:p-6', focused === `sale-${s.sale_id}` ? 'border-2 border-ink' : 'border-line')}>
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="ae-display text-2xl uppercase">{s.vehicle}</h2>
                <p className="mt-1 text-sm text-ink-muted">{formatPurchaseDate(s)} · Receipt <span className="ae-tabular">{s.reference}</span></p>
              </div>
              <Badge tone={stageTone(s)}>{stage}</Badge>
            </header>

            <dl className="mt-5 grid gap-x-8 sm:grid-cols-2">
              {rows.map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 text-sm">
                  <dt className="text-ink-muted">{label}</dt><dd className="ae-tabular font-semibold">{formatPrice(value)}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-4 space-y-2 text-sm">
              {s.cash_received != null && <p>Showroom payment <span className="ae-tabular font-semibold">{formatPrice(s.cash_received)}</span> · Confirmed financing <span className="ae-tabular font-semibold">{formatPrice(s.external_funding)}</span></p>}
              {s.balance_due != null && <p>Balance due <span className="ae-tabular font-semibold">{formatPrice(s.balance_due)}</span></p>}
              {s.stage === 'Awaiting pickup' && (
                <Alert tone={s.refund_requested ? 'warning' : 'info'}>
                  {s.refund_requested ? 'Cancellation requested. Awaiting manager approval.'
                    : s.refund_if_cancelled == null ? 'Showroom staff will confirm your payment before pickup.'
                      : 'Pick up at the showroom. Staff will verify your VIN before releasing the car.'}
                  {s.pickup_deadline && <span className="mt-1 block">Collect by {formatAccountDateTime(s.pickup_deadline)}</span>}
                </Alert>
              )}
              {s.vin && <p>Verified VIN <span className="ae-tabular">{s.vin}</span> · <Link to="/account/garage" className="ae-link font-semibold">View garage</Link></p>}
            </div>

            {s.cancellation && <div className="mt-4"><CancellationTimeline cancellation={s.cancellation} /></div>}

            {s.stage === 'Awaiting pickup' && s.refund_if_cancelled != null && !s.refund_requested && (
              <details className="ae-disclosure mt-4 rounded-ae border border-line">
                <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
                  <span>Cancellation and refund terms</span>
                  <span className="flex items-center gap-2 text-sm font-normal text-ink-muted">
                    <span className="ae-disclosure-closed">Show</span><span className="ae-disclosure-open">Hide</span>
                    <Icons.ChevronDown className="ae-disclosure-chevron h-5 w-5 transition-transform" />
                  </span>
                </summary>
                <div className="border-t border-line px-4 pb-4 pt-3">
                <p className="my-2 text-sm">Manager approval returns <span className="ae-tabular font-semibold">{formatPrice(s.refund_if_cancelled)}</span> to your demo wallet: {s.refund_percent ?? 80}% of cash and wallet payments including the deposit. The showroom keeps a {100 - (s.refund_percent ?? 80)}% cancellation fee{s.cancellation_fee_if_cancelled != null && <> of <span className="ae-tabular font-semibold">{formatPrice(s.cancellation_fee_if_cancelled)}</span></>}.</p>
                {s.trade_in_id && <p className="text-sm">Your original trade-in #{s.trade_in_id} must be returned before either vehicle is released.</p>}
                <SlantButton variant="outline" arrow={false} className="mt-3" disabled={pending === s.sale_id} onClick={() => act(s, 'cancel')}>
                  {s.trade_in_id ? 'Agree to trade-in return and request cancellation' : 'Request cancellation'}
                </SlantButton>
                </div>
              </details>
            )}

            <nav aria-label={`Purchase ${s.reference} links`} className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4">
              {s.enquiry_id
                ? <SlantButton as={Link} to={`/account/enquiries/${s.enquiry_id}`}>Purchase messages</SlantButton>
                : <SlantButton disabled={pending === s.sale_id} loading={pending === s.sale_id} loadingLabel="Opening…" onClick={() => act(s, 'message')}>Message the showroom</SlantButton>}
              <Link className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold" to={`/account/deals/${s.deal_id}`}>Deal #{s.deal_id} history</Link>
              {s.reservation_id && <Link className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold" to={`/account/receipts/reservation/${s.reservation_id}`}>View deposit receipt</Link>}
            </nav>
          </article>
        );
      })}
    </section>
  );
}
