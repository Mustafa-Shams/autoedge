/**
 * RestockPriorityPage — staff view showing out-of-stock vehicles ranked by
 * number of customer restock requests. Staff can restock a vehicle (add quantity).
 *
 * Spec 7.4, 10.4 — reads v_restock_priority, action "Restock {quantity ≥ 1}".
 * Phase 9c: same request and restock action; kit table, priority badges (icon + text), kit dialog, toast.
 */
import { useState, useEffect, useCallback } from 'react';
import { getRestockPriority, restockVehicle } from '../../api/restockApi';
import { RefreshCw, Plus, Clock, Flame, TrendingUp, Minus } from 'lucide-react';
import { Badge, Button, DataTable, Modal, SlantButton, Toast, pageSlice } from '../../ui/kit';
import { formatCurrencyOrDash as formatPrice, formatDate } from '../../utils/formatters';
import { loadErrorText } from '../../utils/listText';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import FormField from '../../components/common/FormField';
import ListFooter from '../../components/common/ListFooter';

/** Rank 1 is the top priority, 2–3 high, the rest normal: icon + text + colour. */
function PriorityBadge({ rank }) {
  const p = rank === 1 ? { tone: 'danger', icon: Flame, text: 'Top priority' }
    : rank <= 3 ? { tone: 'warning', icon: TrendingUp, text: 'High' } : { tone: 'neutral', icon: Minus, text: 'Normal' };
  const Icon = p.icon;
  return (
    <span className="flex items-center gap-2">
      <span className="ae-tabular inline-flex h-7 w-7 items-center justify-center rounded-full border border-line text-xs font-bold text-ink">{rank}</span>
      <Badge tone={p.tone} icon={false} className="whitespace-nowrap"><Icon aria-hidden="true" className="h-3 w-3" />{p.text}</Badge>
    </span>
  );
}

export default function RestockPriorityPage() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [restockTarget, setRestockTarget] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getRestockPriority();
      setItems(res.data.items || []);
    } catch {
      setError(loadErrorText('restock priority'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenRestock = (item) => {
    setRestockTarget(item);
    setQuantity(1);
    setSubmitError(null);
    setSuccessMessage(null);
  };

  const handleCloseRestock = () => {
    setRestockTarget(null);
    setQuantity(1);
    setSubmitError(null);
  };

  const handleRestock = async () => {
    if (quantity < 1) {
      setSubmitError('Quantity must be at least 1.');
      return;
    }
    try {
      setSubmitting(true);
      setSubmitError(null);
      const res = await restockVehicle(restockTarget.vehicle_id, { quantity });
      setSuccessMessage(`Restocked ${res.data.year} ${res.data.make} ${res.data.model} — new stock: ${res.data.new_stock}`);
      handleCloseRestock();
      await fetchData();
    } catch (err) {
      setSubmitError(err.response?.data?.detail || 'Restock failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const name = (item) => `${item.year} ${item.make} ${item.model}`;
  const columns = [
    { key: 'rank', label: 'Priority', render: (item) => <PriorityBadge rank={items.indexOf(item) + 1} /> },
    { key: 'vehicle', label: 'Vehicle', primary: true, render: (item) => <span className="font-semibold text-ink">{name(item)}</span> },
    { key: 'price', label: 'Price', align: 'right', nowrap: true, render: (item) => formatPrice(item.price) },
    { key: 'open_requests', label: 'Open requests', render: (item) => (
      <Badge tone="warning" icon={false} className="whitespace-nowrap"><Clock aria-hidden="true" className="h-3 w-3" />{item.open_requests} request{item.open_requests !== 1 ? 's' : ''}</Badge>
    ) },
    { key: 'oldest_request_at', label: 'Oldest request', nowrap: true, render: (item) => <span className="ae-tabular">{formatDate(item.oldest_request_at)}</span> },
    { key: 'action', label: 'Action', render: (item) => (
      <Button size="sm" onClick={() => handleOpenRestock(item)} aria-label={`Restock ${name(item)}`} icon={<Plus aria-hidden="true" className="h-4 w-4" />}>Restock</Button>
    ) },
  ];

  return (
    <div>
      <PageHeader eyebrow="Inventory" title="Restock priority" description="Out-of-stock vehicles ranked by customer demand"
        actions={<Button variant="outline" size="sm" onClick={fetchData} disabled={loading} icon={<RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}>Refresh</Button>} />

      {loading ? <LoadingSpinner message="Loading restock priority…" rows={5} />
        : error ? <ErrorState message={error} onRetry={fetchData} />
          : items.length === 0 ? <EmptyState title="No restock requests" message="All vehicles are in stock or no customers have requested restocks." />
            : (
              <DataTable caption="Restock priority" columns={columns} rows={pageSlice(items, page, PAGE_SIZE).rows} rowKey={(item) => item.vehicle_id}
                footer={(
                  <div className="space-y-3">
                  <ListFooter page={pageSlice(items, page, PAGE_SIZE).page} pageSize={PAGE_SIZE} total={items.length} noun="vehicles" onPage={setPage} />
                  <p className="ae-tabular text-sm text-ink-muted">
                    {items.length} out-of-stock vehicle{items.length !== 1 ? 's' : ''} with active requests — {items.reduce((sum, i) => sum + i.open_requests, 0)} total open requests
                  </p>
                  </div>
                )} />
            )}

      <Modal open={Boolean(restockTarget)} onClose={handleCloseRestock} size="sm" title="Restock vehicle" dismissible={!submitting}
        description={restockTarget ? name(restockTarget) : ''}
        onSubmit={(e) => { e.preventDefault(); handleRestock(); }}
        footer={(
          <>
            <SlantButton type="button" variant="outline" arrow={false} onClick={handleCloseRestock} disabled={submitting}>Cancel</SlantButton>
            <SlantButton type="submit" loading={submitting} loadingLabel="Restocking…">Restock +{quantity}</SlantButton>
          </>
        )}>
        {restockTarget && (
          <FormField label="Quantity to add" required error={submitError}
            hint={`This will add stock and notify ${restockTarget.open_requests} customer${restockTarget.open_requests !== 1 ? 's' : ''} who requested this car.`}>
            <input id="restockprioritypage-quantity-to-add" type="number" min="1" value={quantity} autoFocus className="input" placeholder="e.g. 2"
              onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))} />
          </FormField>
        )}
      </Modal>

      <Toast open={Boolean(successMessage)} tone="success" onClose={() => setSuccessMessage(null)}>{successMessage}</Toast>
    </div>
  );
}
