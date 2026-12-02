import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAuth from '../../hooks/useAuth';
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import * as storeApi from '../../api/storeApi';
import { Alert, CarImage, Modal, RadioGroup, SlantButton, Spinner } from '../../ui/kit';
import CardPayment from './CardPayment';
import { CARD_QUERY } from '../../hooks/useMyCard';
import { CVV_REQUIRED, cardPaymentError, isCvv } from '../../utils/cardPayment';
import { formatPrice } from '../../utils/formatters';
import { formatAccountDayAtTime } from '../../utils/accountDates';

const HOLD_OPTIONS = [
  { days: 7, label: '7 days' },
  { days: 14, label: '14 days' },
  { days: 21, label: '21 days' },
  { days: 30, label: '30 days' },
];



function generateIdempotencyKey() {
  // Generate a UUID v4
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function CheckoutModal({
  isOpen,
  onClose,
  vehicle,
  onSuccess,
}) {
  const navigate = useNavigate();

  // State
  const [holdDays, setHoldDays] = useState(14);
  const [cvv, setCvv] = useState('');
  const [cardError, setCardError] = useState(null); // card refusals: field or card alert
  const [error, setError] = useState('');
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState('form'); // 'form' | 'processing' | 'success' | 'error'
  const [bankSummary, setBankSummary] = useState(null);
  const [loadingBank, setLoadingBank] = useState(true);
  const { customer } = useAuth();
  const quote = useQuery({
    queryKey: ['hold-terms', customer?.customer_id, vehicle?.vehicle_id, holdDays, isOpen],
    enabled: Boolean(isOpen && vehicle),
    queryFn: async () => (await storeApi.getHoldQuote(vehicle.vehicle_id, holdDays)).data,
    refetchOnWindowFocus: false,
  });
  const [submitting, setSubmitting] = useState(false);

  // Generate a fresh idempotency key when modal opens (spec: UUID created on modal open)
  const idempotencyKey = useMemo(() => {
    if (isOpen) return generateIdempotencyKey();
    return '';
  }, [isOpen]);

  // Fetch bank summary when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setPhase('form');
    setCvv('');
    setCardError(null);
    setError('');
    setSubmitting(false);
    setLoadingBank(true);

    storeApi.getBankSummary()
      .then((res) => setBankSummary(res.data))
      .catch(() => setBankSummary(null))
      .finally(() => setLoadingBank(false));
  }, [isOpen]);



  if (!vehicle) return null;

  const terms = quote.data;
  const price = Number(terms?.price ?? vehicle.price);
  const deposit = Number(terms?.deposit ?? 0);
  const balanceDueAtShowroom = price - deposit;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !terms || quote.isFetching || phase !== 'form') return;

    if (!isCvv(cvv)) {
      setCardError(CVV_REQUIRED);
      return;
    }

    setError('');
    setCardError(null);
    setSubmitting(true);
    setPhase('processing');

    try {
      const res = await storeApi.createReservation({
        vehicle_id: vehicle.vehicle_id,
        hold_days: holdDays,
        cvv,
        quote_token: terms.token,
        idempotency_key: idempotencyKey,
      });

      onSuccess?.();
      onClose();
      navigate(`/account/deals/${res.data.deal_id}`);
    } catch (err) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail || '';
      const card = cardPaymentError(err);

      if (card) {
        setCardError(card);
        if (card.code === 'declined') setCvv('');
        queryClient.invalidateQueries({ queryKey: CARD_QUERY }); // lock minutes and status are fresh
      } else if (status === 402) {
        setError(detail || 'Payment declined — insufficient funds.');
      } else if (status === 409) {
        quote.refetch();
        setError(detail || 'This car was just reserved or sold out.');
      } else if (status === 422) {
        const msg = err.response?.data?.detail;
        if (Array.isArray(msg)) {
          setError(msg.map((m) => m.msg || m.message || JSON.stringify(m)).join('; '));
        } else {
          setError(detail || 'Invalid request. Please check your inputs.');
        }
      } else {
        setError('Something went wrong. Please try again.');
      }

      setPhase('form');
      setSubmitting(false);
    }
  };

  const vehicleName = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const balance = bankSummary ? parseFloat(bankSummary.balance) : 0;
  const insufficient = Boolean(bankSummary && terms && balance < deposit);
  const processing = phase === 'processing';
  const dirty = cvv.length > 0;
  const errorActions = error && (
    <>
      {error.includes('insufficient funds') && (
        <button type="button" className="ae-link font-semibold" onClick={() => { navigate('/account/bank'); onClose(); }}>
          Top up demo balance
        </button>
      )}
      {(error.includes('reserved') || error.includes('sold out') || error.includes('stock')) && (
        <button type="button" className="ae-link font-semibold" onClick={() => {
          // TODO: restock request in P41
          onClose();
        }}>
          Request this car
        </button>
      )}
    </>
  );

  return (
    <Modal open={isOpen} onClose={onClose} title="Reserve Vehicle" eyebrow="Reservation" size="md"
      onSubmit={processing ? (e) => e.preventDefault() : handleSubmit}
      dismissible={!processing && !dirty} escClose={!processing}
      footer={processing ? null : (
        <>
          <SlantButton variant="outline" arrow={false} onClick={onClose}>Cancel</SlantButton>
          <SlantButton type="submit" loading={submitting} loadingLabel="Processing…"
            disabled={submitting || loadingBank || !bankSummary || !terms || quote.isFetching || quote.isError}>
            {terms ? `Pay ${formatPrice(deposit)}` : 'Loading quote…'}
          </SlantButton>
        </>
      )}>
      {processing ? (
        <div className="flex items-center gap-3 py-10" role="status">
          <Spinner />
          <p className="text-base text-ink">Processing reservation payment…</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Car summary */}
          <div className="flex items-center gap-4">
            <CarImage src={vehicle.main_image_url} alt={vehicleName} preset="thumb" sizes="128px"
              markHeight={28} className="aspect-video w-28 shrink-0 rounded-ae-sm" />
            <div className="min-w-0">
              <p className="ae-display text-xl uppercase leading-tight text-ink">{vehicle.make} {vehicle.model}</p>
              <p className="mt-0.5 text-sm text-ink-muted">
                {[vehicle.year, vehicle.color, vehicle.fuel_type, vehicle.transmission].filter(Boolean).join(' · ')}
              </p>
              <p className="ae-tabular mt-1 text-lg font-semibold text-ink">{formatPrice(price)}</p>
            </div>
          </div>

          {/* Hold period */}
          <RadioGroup label="Hold period" name="hold-period" value={holdDays}
            onChange={(days) => setHoldDays(Number(days))}
            options={HOLD_OPTIONS.map((opt) => ({ value: opt.days, label: opt.label }))} />

          {quote.isError && (
            <Alert tone="error" actions={<button type="button" className="ae-link font-semibold" onClick={() => quote.refetch()}>Retry</button>}>
              Could not load hold terms.
            </Alert>
          )}
          {quote.isFetching && <p role="status" className="flex items-center gap-2 text-sm text-ink-muted"><Spinner /> Loading hold terms…</p>}
          {terms && (
            <div className="space-y-3">
              <dl className="divide-y divide-line rounded-ae-sm border border-line">
                <div className="flex items-baseline justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="text-ink-muted">Vehicle price</dt>
                  <dd className="ae-tabular text-ink">{formatPrice(price)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="text-ink-muted">Reservation deposit</dt>
                  <dd className="ae-tabular font-semibold text-accent">{formatPrice(deposit)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="text-ink-muted">Purchase balance after deposit</dt>
                  <dd className="ae-tabular font-medium text-ink">{formatPrice(balanceDueAtShowroom)}</dd>
                </div>
              </dl>
              <p className="text-sm text-ink-muted">
                Hold expires {formatAccountDayAtTime(terms.expires_at)}.
              </p>
              <p className="text-sm text-ink-muted">
                Cancel this hold before purchase and your demo wallet receives {formatPrice(terms.refund)}. The cancellation fee is {formatPrice(deposit - Number(terms.refund))}.
              </p>
            </div>
          )}

          {/* Pay from: demo bank account */}
          <div>
            <p className="ae-label mb-2 text-ink-muted">Pay from</p>
            {loadingBank ? (
              <p className="flex items-center gap-2 rounded-ae-sm border border-line px-4 py-3 text-sm text-ink-muted" role="status">
                <Spinner /> Loading bank account…
              </p>
            ) : bankSummary ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-4 rounded-ae-sm bg-night px-4 py-3 text-white">
                  <div className="min-w-0">
                    <p className="text-sm">AutoEdge Demo Bank{bankSummary.card_last4 && ` · Ending in ${bankSummary.card_last4}`}</p>
                    <p className="text-xs text-night-muted">{bankSummary.customer_name || 'Account Holder'} · Available balance</p>
                  </div>
                  <p className="ae-tabular text-lg font-semibold">{formatPrice(balance)}</p>
                </div>
                {insufficient && (
                  <Alert tone="error">
                    Insufficient funds — you need {formatPrice(deposit)} but have {formatPrice(bankSummary.balance)}
                  </Alert>
                )}
              </div>
            ) : (
              <Alert tone="error">Unable to load bank account. Please try again.</Alert>
            )}
          </div>

          {/* Card authorisation: the demo card's CVV (docs/CARD_SYSTEM.md) */}
          <CardPayment id="checkout-cvv" cvv={cvv} error={cardError}
            onCvvChange={(value) => { setCvv(value); if (cardError?.field || typeof cardError === 'string') setCardError(null); if (error) setError(''); }} />

          {error && <Alert tone="error" actions={errorActions}>{error}</Alert>}

          {/* Demo note (Article XVIII) */}
          <Alert tone="info">Demo project — no real money is being charged. This is a simulated bank transaction.</Alert>
        </div>
      )}
    </Modal>
  );
}
