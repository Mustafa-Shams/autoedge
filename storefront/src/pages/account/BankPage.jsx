/**
 * BankPage — full implementation per spec 8.1-8.2.
 * Bank card visual, statement table (date, ref, description, debit red/credit green,
 * balance_after), filter by type, pagination, top-up modal.
 */
import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import * as storeApi from '../../api/storeApi';
import BankCard from '../../components/payment/BankCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import useAuth from '../../hooks/useAuth';
import { formatPrice } from '../../utils/formatters';
import BackButton from '../../components/common/BackButton';
import { formatAccountDateTime } from '../../utils/accountDates';
import { Alert, Input, Modal, SlantButton } from '../../ui/kit';

const TXN_TYPE_FILTERS = [
  { value: '', label: 'All Transactions' },
  { value: 'Debit', label: 'Debits Only' },
  { value: 'Credit', label: 'Credits Only' },
];

const PAGE_SIZE = 15;

// Only the car name inside the sentence is a link (to the receipt / purchase), plus "Deal #N".
const CAR_IN_TEXT = /\b(?:19|20)\d{2} [^()·—,]+?(?=\s*(?:\(|·|—|,|$))/;

function StatementDescription({ txn }) {
  const path = txn.sale_id ? `/account/purchases#sale-${txn.sale_id}`
    : txn.reservation_id ? `/account/receipts/reservation/${txn.reservation_id}`
    : txn.service_booking_id ? `/account/receipts/service/${txn.service_booking_id}` : null;
  const text = txn.description || '';
  const m = path ? CAR_IN_TEXT.exec(text) : null;
  return (
    <>
      {m ? (
        <>{text.slice(0, m.index)}<Link className="ae-link font-semibold" to={path}>{m[0]}</Link>{text.slice(m.index + m[0].length)}</>
      ) : text}
      {path && !m && <> <Link className="ae-link font-semibold" to={path}>View</Link></>}
      {txn.deal_id && <> · <Link className="ae-link font-semibold" to={`/account/deals/${txn.deal_id}`}>Deal #{txn.deal_id}</Link></>}
    </>
  );
}

export default function BankPage() {
  const { customer } = useAuth();
  const location = useLocation();

  // Bank summary
  const [bankSummary, setBankSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  // Full account number and demo CVV for the flip card (owner-only endpoint)
  const [cardDetails, setCardDetails] = useState(null);


  // Transactions
  const [transactions, setTransactions] = useState([]);
  const [loadingTxns, setLoadingTxns] = useState(true);
  const [txnPage, setTxnPage] = useState(1);
  const [txnTotal, setTxnTotal] = useState(0);
  const [txnFilter, setTxnFilter] = useState('');

  // Top-up modal
  const [showTopUp, setShowTopUp] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('');
  const [topUpError, setTopUpError] = useState('');
  const [topUpLoading, setTopUpLoading] = useState(false);
  const [topUpSuccess, setTopUpSuccess] = useState('');

  // Error
  const [error, setError] = useState('');

  // Fetch bank summary
  const fetchSummary = useCallback(async () => {
    try {
      setLoadingSummary(true);
      const res = await storeApi.getBankSummary();
      setBankSummary(res.data);
      storeApi.getSensitiveBankDetails().then((r) => setCardDetails(r.data)).catch(() => setCardDetails(null));
    } catch (err) {
      setError('Failed to load bank account.');
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  // Fetch transactions
  const fetchTransactions = useCallback(async (page = 1, filter = '') => {
    try {
      setLoadingTxns(true);
      const params = { page, page_size: PAGE_SIZE };
      if (filter) params.txn_type = filter;
      const res = await storeApi.getBankTransactions(params);
      setTransactions(res.data.items || res.data.transactions || []);
      setTxnTotal(res.data.total || 0);
    } catch {
      // Keep existing data
    } finally {
      setLoadingTxns(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
    fetchTransactions(1, txnFilter);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Refetch when filter changes
  useEffect(() => {
    setTxnPage(1);
    fetchTransactions(1, txnFilter);
  }, [txnFilter, fetchTransactions]);

  // Handle page change
  const handlePageChange = (newPage) => {
    setTxnPage(newPage);
    fetchTransactions(newPage, txnFilter);
  };

  // Handle top-up
  const handleTopUp = async (e) => {
    e.preventDefault();
    const amount = parseFloat(topUpAmount);
    if (isNaN(amount) || amount < 100 || amount > 50000) {
      setTopUpError('Amount must be between $100.00 and $50,000.00');
      return;
    }

    setTopUpLoading(true);
    setTopUpError('');
    setTopUpSuccess('');

    try {
      await storeApi.topUp({ amount });
      setTopUpSuccess(`Successfully added ${formatPrice(amount)} to your balance!`);
      setTopUpAmount('');
      // Refresh data
      await Promise.all([fetchSummary(), fetchTransactions(1, txnFilter)]);
      setTxnPage(1);
      // Auto-close after a moment
      setTimeout(() => {
        setShowTopUp(false);
        setTopUpSuccess('');
      }, 2000);
    } catch (err) {
      const detail = err.response?.data?.detail || '';
      if (err.response?.status === 429 || detail.includes('5 top-ups') || detail.includes('rate') || detail.includes('limit')) {
        setTopUpError('You have reached the maximum of 5 top-ups in 24 hours. Please try again later.');
      } else {
        setTopUpError(detail || 'Top-up failed. Please try again.');
      }
    } finally {
      setTopUpLoading(false);
    }
  };

  // Payment forms link to #card; scroll once the card has rendered.
  useEffect(() => {
    if (bankSummary && location.hash === '#card') document.getElementById('card')?.scrollIntoView({ block: 'start' });
  }, [bankSummary, location.hash]);

  const totalPages = Math.ceil(txnTotal / PAGE_SIZE);

  if (loadingSummary) return <LoadingSpinner fullPage text="Loading bank account…" />;

  if (error && !bankSummary) {
    return (
      <EmptyState
        title="Bank Account Unavailable"
        description={error}
        action={fetchSummary}
        actionLabel="Try Again"
      />
    );
  }

  return (
    <div>
      <BackButton fallback="/account" label="Back to Account" className="mb-4" />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1>Bank Account</h1>
          <p className="text-text-secondary text-sm mt-1">Manage your AutoEdge Demo Bank account</p>
        </div>
        <SlantButton onClick={() => {
          setShowTopUp(true);
          setTopUpError('');
          setTopUpSuccess('');
          setTopUpAmount('');
        }}>
          Top Up Balance
        </SlantButton>
      </div>

      {/* Bank card */}
      {bankSummary && (
        <section id="card" className="mb-8 grid gap-6 md:grid-cols-2 items-start scroll-mt-24" aria-label="Demo card">
          <BankCard
            bankName="AutoEdge Demo Bank"
            cardLast4={bankSummary.card_last4}
            customerName={customer?.full_name || bankSummary.customer_name || 'Account Holder'}
            balance={parseFloat(bankSummary.balance)}
            accountNumber={cardDetails?.account_number}
            demoCvv={cardDetails?.demo_cvv}
            className="max-w-md"
          />
          <div className="rounded-ae border border-bg-border bg-bg-card p-4 text-sm text-text-secondary">
            <h2 className="text-base font-semibold text-text-primary mb-2">Where your PIN is needed</h2>
            <p className="mb-2">Your card PIN is your AutoEdge <strong className="text-text-primary">login password</strong>. You type it to approve a payment from this card:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Paying a reservation deposit</li>
              <li>Buy now or Complete purchase</li>
              <li>Paying a service booking fee</li>
            </ul>
            <p className="mt-2">Top-ups do not need the PIN. Flip the card to see the demo CVV, and use the eye button to show the full number.</p>
          </div>
        </section>
      )}

      {/* Demo note (Article XVIII) */}
      <Alert tone="warning" className="mb-6">
        Demo project — no real money. This is a simulated bank account with demo funds.
        Use &quot;Top Up Balance&quot; to add more demo funds.
      </Alert>

      {/* Statement section */}
      <div className="bg-bg-card border border-bg-border rounded-ae overflow-hidden">
        {/* Statement header */}
        <div className="flex items-center justify-between p-4 border-b border-bg-border">
          <h2 className="text-lg font-semibold text-text-primary">Statement</h2>
          <div className="flex items-center gap-2">
            <select aria-label="Filter wallet transactions"
              value={txnFilter}
              onChange={(e) => setTxnFilter(e.target.value)}
              className="ae-select"
            >
              {TXN_TYPE_FILTERS.map((f) => (
                <option key={f.value} value={f.value}>{f.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Transactions table */}
        {loadingTxns ? (
          <LoadingSpinner text="Loading transactions…" />
        ) : transactions.length === 0 ? (
          <EmptyState
            title="No transactions"
            description={txnFilter ? 'No transactions match this filter.' : 'Your statement will appear here after your first transaction.'}
            className="py-12"
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full table-fixed text-sm">
                <colgroup><col className="w-44" /><col /><col className="w-28" /><col className="w-28" /><col className="w-32" /></colgroup>
                <thead>
                  <tr className="bg-bg-elevated text-text-muted text-xs uppercase tracking-wider">
                    <th className="px-4 py-3 text-left font-medium">Date · Reference</th>
                    <th className="px-4 py-3 text-left font-medium">Description</th>
                    <th className="px-4 py-3 text-right font-medium">Debit</th>
                    <th className="px-4 py-3 text-right font-medium">Credit</th>
                    <th className="px-4 py-3 text-right font-medium">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bg-border">
                  {transactions.map((txn, idx) => {
                    const isDebit = txn.direction === 'Debit';
                    return (
                      <tr key={txn.transaction_id || idx} className="hover:bg-bg-elevated/50 transition-colors">
                        <td className="px-4 py-3 align-top text-text-secondary">
                          <span className="block whitespace-nowrap">{formatAccountDateTime(txn.created_at)}</span>
                          <span className="mt-0.5 block truncate font-mono text-xs text-text-muted" title={txn.reference_code}>{txn.reference_code}</span>
                        </td>
                        <td className="px-4 py-3 align-top text-text-primary">
                          <StatementDescription txn={txn} />
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {isDebit ? (
                            <span className="text-status-cancelled font-medium">
                              -{formatPrice(txn.amount)}
                            </span>
                          ) : (
                            <span className="text-text-muted">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {!isDebit ? (
                            <span className="text-status-available font-medium">
                              +{formatPrice(txn.amount)}
                            </span>
                          ) : (
                            <span className="text-text-muted">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-text-primary font-medium whitespace-nowrap">
                          {formatPrice(txn.balance_after)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-bg-border xl:hidden">
              {transactions.map((txn, idx) => {
                const isDebit = txn.direction === 'Debit';
                return (
                  <div key={txn.transaction_id || idx} className="p-4">
                    <div className="mb-1 flex items-start justify-between gap-4">
                      <p className="min-w-0 text-sm text-text-primary"><StatementDescription txn={txn} /></p>
                      <span className={`ae-tabular shrink-0 text-sm font-semibold ${isDebit ? 'text-status-cancelled' : 'text-status-available'}`}>
                        {isDebit ? '-' : '+'}{formatPrice(txn.amount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <p className="text-xs text-text-muted">
                        {formatAccountDateTime(txn.created_at)} · <span className="font-mono">{txn.reference_code}</span>
                      </p>
                      <p className="ae-tabular text-xs text-text-secondary">
                        Bal: {formatPrice(txn.balance_after)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-bg-border">
                <p className="text-xs text-text-muted">
                  Page {txnPage} of {totalPages} · {txnTotal} transaction{txnTotal !== 1 ? 's' : ''}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePageChange(txnPage - 1)}
                    disabled={txnPage <= 1}
                    className="px-3 py-1.5 text-xs font-medium text-text-secondary bg-bg-elevated hover:bg-bg-border rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => handlePageChange(txnPage + 1)}
                    disabled={txnPage >= totalPages}
                    className="px-3 py-1.5 text-xs font-medium text-text-secondary bg-bg-elevated hover:bg-bg-border rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Top-up dialog (kit Modal) ──────────────────────────── */}
      <Modal open={showTopUp} onClose={() => setShowTopUp(false)} title="Top Up Demo Balance" eyebrow="Demo wallet" size="sm"
        onSubmit={handleTopUp} dismissible={!topUpLoading && !topUpAmount} escClose={!topUpLoading}
        footer={(
          <>
            <SlantButton variant="outline" arrow={false} onClick={() => setShowTopUp(false)}>Cancel</SlantButton>
            <SlantButton type="submit" loading={topUpLoading} loadingLabel="Adding…" disabled={topUpLoading || !topUpAmount}>
              {`Add ${topUpAmount ? formatPrice(parseFloat(topUpAmount) || 0) : 'Funds'}`}
            </SlantButton>
          </>
        )}>
        <div className="space-y-5">
          <Input id="topup-amount" type="number" min="100" max="50000" step="0.01" label="Amount (USD)" required
            value={topUpAmount} placeholder="1000.00" inputMode="decimal"
            onChange={(e) => { setTopUpAmount(e.target.value); setTopUpError(''); }}
            hint="Min $100.00 · Max $50,000.00 · Up to 5 top-ups per 24 hours"
            error={topUpError.startsWith('Amount must') ? topUpError : undefined} />

          {/* Quick amounts */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Quick amounts">
            {[1000, 5000, 10000, 25000].map((amt) => (
              <button key={amt} type="button" aria-pressed={String(amt) === topUpAmount}
                onClick={() => { setTopUpAmount(String(amt)); setTopUpError(''); }}
                className={`ae-tabular inline-flex min-h-[44px] items-center justify-center rounded-ae-sm border text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  String(amt) === topUpAmount ? 'border-2 border-ink bg-ink text-white' : 'border-ink-muted/50 text-ink hover:border-ink'}`}>
                {formatPrice(amt, false)}
              </button>
            ))}
          </div>

          {topUpError && !topUpError.startsWith('Amount must') && <Alert tone="error">{topUpError}</Alert>}
          {topUpSuccess && <Alert tone="success">{topUpSuccess}</Alert>}
          <Alert tone="info">Demo project — these are simulated funds, not real money.</Alert>
        </div>
      </Modal>
    </div>
  );
}
