/**
 * BankPage — full implementation per spec 8.1-8.2.
 * Demo card (flip for the CVV, freeze / unfreeze: MyCardPanel), statement (BankStatement: table from 1280px, cards below,
 * filter, paging, loading / error / empty states), top-up modal. New UI kit and tokens only.
 */
import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import * as storeApi from '../../api/storeApi';
import MyCardPanel from '../../components/payment/MyCardPanel';
import BankStatement from '../../components/account/BankStatement';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { formatPrice } from '../../utils/formatters';
import BackButton from '../../components/common/BackButton';
import { Alert, Input, Modal, SlantButton } from '../../ui/kit';

const PAGE_SIZE = 15;

export default function BankPage() {
  const location = useLocation();

  // Bank summary
  const [bankSummary, setBankSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);


  // Transactions
  const [transactions, setTransactions] = useState([]);
  const [loadingTxns, setLoadingTxns] = useState(true);
  const [txnPage, setTxnPage] = useState(1);
  const [txnTotal, setTxnTotal] = useState(0);
  const [txnFilter, setTxnFilter] = useState('');
  const [txnError, setTxnError] = useState(false);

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
      setTxnError(false);
      const params = { page, page_size: PAGE_SIZE };
      if (filter) params.txn_type = filter;
      const res = await storeApi.getBankTransactions(params);
      setTransactions(res.data.items || res.data.transactions || []);
      setTxnTotal(res.data.total || 0);
    } catch {
      setTxnError(true);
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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1>Bank Account</h1>
          <p className="mt-1 text-sm text-ink-muted">Manage your AutoEdge Demo Bank account</p>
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

      {/* Demo card: flip for the CVV, freeze / unfreeze (docs/CARD_SYSTEM.md) */}
      {bankSummary && (
        <section id="card" className="mb-8 scroll-mt-24" aria-label="Your demo card">
          <MyCardPanel balance={bankSummary.balance} accountMasked={bankSummary.account_number_masked} />
        </section>
      )}

      {/* Demo note (Article XVIII) */}
      <Alert tone="warning" className="mb-6">
        Demo project — no real money. This is a simulated bank account with demo funds.
        Use &quot;Top Up Balance&quot; to add more demo funds.
      </Alert>

      {/* Statement (new UI kit and tokens only) */}
      <BankStatement transactions={transactions} loading={loadingTxns} error={txnError}
        onRetry={() => fetchTransactions(txnPage, txnFilter)} filter={txnFilter} onFilter={setTxnFilter}
        page={txnPage} pages={totalPages} total={txnTotal} onPage={handlePageChange} />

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
