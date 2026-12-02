/**
 * TradeInsPage — staff page for managing customer trade-in requests.
 * Lists trade-ins, allows setting Under Review / Offer Made with offered value.
 * Spec 7.7, 10.4.
 * Phase 9c: same requests, filter, paging, review and offer actions and the acquisition workflow; kit table (card
 * list on narrow screens), kit dialogs, kit lightbox, toast for success, shared dates and money.
 */
import { useState, useEffect, useCallback } from 'react';
import { getTradeIn, getTradeIns, updateTradeIn } from '../../api/tradeInsApi';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw, Search, HandCoins, ImageOff } from 'lucide-react';
import { Alert, Button, DataTable, Lightbox, Modal, SlantButton, Toast, presetSrcSet, presetUrl } from '../../ui/kit';
import AcquisitionPanel from './AcquisitionPanel';
import { formatCurrencyOrDash as formatPrice, formatDate, formatDateTime } from '../../utils/formatters';
import { emptyText, loadErrorText, moneyInputValue } from '../../utils/listText';
import PageHeader from '../../components/common/PageHeader';
import FilterBar, { FilterSelect } from '../../components/common/FilterBar';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import DetailList from '../../components/common/DetailList';
import FormField from '../../components/common/FormField';
import ListFooter from '../../components/common/ListFooter';

const STATUS_OPTIONS = ['', 'Submitted', 'Under Review', 'Offer Made', 'Accepted', 'Declined', 'Expired', 'Completed', 'Cancelled'];
/** A trade-in photo (kit thumb preset; the lightbox shows it uncropped); a missing or broken image shows an icon with
 * "Photo unavailable" instead of a blank box. */
function PhotoTile({ src, index, label, onOpen }) {
  const [failed, setFailed] = useState(!src);
  if (failed) {
    return (
      <div role="img" aria-label={`Photo ${index + 1} of ${label} is unavailable`}
        className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-ae-sm border border-line bg-ink/[0.04] p-2 text-center text-xs text-ink-muted">
        <ImageOff aria-hidden="true" className="h-6 w-6" />Photo unavailable
      </div>
    );
  }
  return (
    <button type="button" aria-label={`Open photo ${index + 1}`} onClick={onOpen}
      className="aspect-square overflow-hidden rounded-ae-sm border border-line bg-ink/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
      <img src={presetUrl(src, 'thumb', 320)} srcSet={presetSrcSet(src, 'thumb')} sizes="160px" loading="lazy" decoding="async"
        alt={`Photo ${index + 1} of ${label}`} className="h-full w-full object-cover" onError={() => setFailed(true)} />
    </button>
  );
}

const km = (v) => (v == null ? null : `${Number(v).toLocaleString('en-US')} km`);
const nameOf = (ti) => `${ti.year} ${ti.make} ${ti.model}`;

export default function TradeInsPage() {
  const [params] = useSearchParams();
  const openId = params.get("id");
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const pageSize = 10;

  // Offer modal
  const [offerTarget, setOfferTarget] = useState(null);
  const [offeredValue, setOfferedValue] = useState('');
  const [staffNotes, setStaffNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Detail modal
  const [detailTarget, setDetailTarget] = useState(null);

  // Lightbox state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = { page, page_size: pageSize };
      if (statusFilter) params.status = statusFilter;
      const res = await getTradeIns(params);
      setItems(res.data.items || []);
      setTotal(res.data.total || 0);
    } catch {
      setError(loadErrorText('trade-ins'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    if (!openId) return;
    let active = true;
    getTradeIn(openId).then(res => { if (active) setDetailTarget(res.data); })
      .catch(() => { if (active) setActionError(loadErrorText('this trade-in')); });
    return () => { active = false; };
  }, [openId]);

  const handleSetUnderReview = async (id) => {
    try {
      setActionError(null);
      await updateTradeIn(id, { status: 'Under Review' });
      await fetchData();
      setSuccessMessage('Status updated to Under Review.');
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to update status.');
    }
  };

  const handleOpenOffer = (item) => {
    setOfferTarget(item);
    setOfferedValue('');
    setStaffNotes(item.staff_notes || '');
    setSubmitError(null);
  };

  const handleSubmitOffer = async () => {
    if (!offeredValue || parseFloat(offeredValue) <= 0) {
      setSubmitError('Enter a valid offer amount.');
      return;
    }
    try {
      setSubmitting(true);
      setSubmitError(null);
      await updateTradeIn(offerTarget.trade_in_id, {
        status: 'Offer Made',
        offered_value: parseFloat(offeredValue),
        staff_notes: staffNotes.trim() || null,
      });
      setOfferTarget(null);
      await fetchData();
      setSuccessMessage('Offer submitted successfully!');
    } catch (err) {
      setSubmitError(err.response?.data?.detail || 'Failed to submit offer.');
    } finally {
      setSubmitting(false);
    }
  };

  const estimate = (ti) => ti.offered_value ? formatPrice(ti.offered_value)
    : ti.indicative_low && ti.indicative_high ? `${formatPrice(ti.indicative_low)}–${formatPrice(ti.indicative_high)}` : null;

  const columns = [
    { key: 'vehicle', label: 'Trade-in', primary: true, render: (ti) => (
      <span className="block min-w-0">
        <span className="ae-nowrap-table block font-semibold text-ink">{nameOf(ti)}</span>
        <span className="ae-tabular block text-xs text-ink-muted">{[km(ti.mileage_km), ti.color].filter(Boolean).join(' · ') || '—'}</span>
      </span>
    ) },
    { key: 'customer', label: 'Customer', render: (ti) => (
      <span className="block min-w-0">
        <span className="block text-ink">{ti.customer_name || 'Unknown'}</span>
        <span className="block max-w-[8rem] truncate text-xs text-ink-muted" title={ti.customer_email || undefined}>{ti.customer_email || '—'}</span>
      </span>
    ) },
    { key: 'condition_rating', label: 'Condition', hideNarrow: true, render: (ti) => ti.condition_rating || '—' },
    { key: 'estimate', label: 'Estimate', align: 'right', nowrap: true, render: (ti) => <span className="ae-nowrap-table inline-block">{estimate(ti) || <span className="text-ink-muted">No estimate</span>}</span> },
    { key: 'status', label: 'Status', render: (ti) => <StatusBadge status={ti.status} /> },
    { key: 'created_at', label: 'Date', nowrap: true, hideNarrow: true, render: (ti) => <span className="ae-tabular">{formatDate(ti.created_at)}</span> },
    { key: 'actions', label: 'Actions', wide: true, nowrap: true, render: (ti) => (
      ['Submitted', 'Under Review'].includes(ti.status) ? (
        <span className="flex flex-nowrap items-center gap-1.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          {ti.status === 'Submitted' && (
            <Button size="sm" variant="ghost" className="whitespace-nowrap !px-2" onClick={() => handleSetUnderReview(ti.trade_in_id)}
              aria-label={`Start review of trade-in ${nameOf(ti)}`} icon={<Search aria-hidden="true" className="h-4 w-4" />}>Review</Button>
          )}
          <Button size="sm" variant="outline" className="whitespace-nowrap !px-2" onClick={() => handleOpenOffer(ti)}
            aria-label={`Make an offer for trade-in ${nameOf(ti)}`} icon={<HandCoins aria-hidden="true" className="h-4 w-4" />}>Make offer</Button>
        </span>
      ) : <span className="text-ink-muted">—</span>
    ) },
  ];

  const d = detailTarget;
  // The list row opens at once; the detail call adds the VIN review (a VIN already in our system is flagged, never blocked).
  function openDetail(ti) {
    setDetailTarget(ti);
    getTradeIn(ti.trade_in_id)
      .then(res => setDetailTarget(cur => (cur?.trade_in_id === ti.trade_in_id ? res.data : cur)))
      .catch(() => {});
  }
  return (
    <div>
      <PageHeader eyebrow="Inventory" title="Trade-in requests" description="Review customer trade-in submissions and make offers"
        actions={<Button variant="outline" size="sm" onClick={fetchData} disabled={loading} icon={<RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}>Refresh</Button>} />

      <FilterBar>
        <FilterSelect id="tradein-status" label="Filter trade-ins by status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUS_OPTIONS.filter(Boolean).map((s) => <option key={s} value={s}>{s}</option>)}
        </FilterSelect>
        {!loading && !error && <span className="ae-tabular ml-auto text-sm text-ink-muted">{total} trade-in{total !== 1 ? 's' : ''}</span>}
      </FilterBar>

      {actionError && <Alert tone="error" className="mb-4" onDismiss={() => setActionError(null)}>{actionError}</Alert>}

      {loading ? <LoadingSpinner message="Loading trade-ins…" rows={6} />
        : error ? <ErrorState message={error} onRetry={fetchData} />
          : items.length === 0 ? <EmptyState {...emptyText('trade-ins', { filter: Boolean(statusFilter), firstTime: { title: 'No trade-ins yet', message: 'Trade-in requests from the storefront appear here.' } })} />
            : (
              <DataTable caption="Trade-in requests" columns={columns} rows={items} rowKey={(ti) => ti.trade_in_id}
                onRowClick={openDetail} rowLabel={(ti) => `View trade-in ${nameOf(ti)}`}
                footer={<ListFooter page={page} pageSize={pageSize} total={total} noun="trade-ins" onPage={setPage} />} />
            )}

      <Modal open={Boolean(d)} onClose={() => setDetailTarget(null)} size="lg" eyebrow={d ? `Trade-in #${d.trade_in_id}` : ''} title={d ? nameOf(d) : ''}
        footer={(
          <>
            <SlantButton variant="outline" arrow={false} onClick={() => setDetailTarget(null)}>Close</SlantButton>
            {d && ['Submitted', 'Under Review'].includes(d.status) && (
              <SlantButton onClick={() => { const row = d; setDetailTarget(null); handleOpenOffer(row); }}>Make offer</SlantButton>
            )}
          </>
        )}>
        {d && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={d.status} />
              <span className="ae-tabular text-sm text-ink-muted">{[km(d.mileage_km), d.condition_rating, d.color].filter(Boolean).join(' · ')}</span>
            </div>
            {d.vin && (
              <section aria-label="VIN">
                <p className="ae-label mb-1 text-ink-muted">VIN from the customer</p>
                <p className="ae-tabular font-mono text-sm tracking-[0.12em] text-ink">{d.vin}</p>
              </section>
            )}
            {d.vin_review && <Alert tone="warning" title="Check this VIN">{d.vin_review}</Alert>}
            <AcquisitionPanel trade={d} refresh={async row => { setDetailTarget(row); await fetchData(); }} />
            {d.description && (
              <section aria-label="Description">
                <p className="ae-label mb-1 text-ink-muted">Description</p>
                <p className="whitespace-pre-line text-sm text-ink">{d.description}</p>
              </section>
            )}
            {d.images?.length > 0 && (
              <section aria-label="Photos">
                <p className="ae-label mb-2 text-ink-muted">Photos ({d.images.length})</p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {d.images.map((img, i) => (
                    <PhotoTile key={img.image_id || i} src={img.image_url} index={i} label={nameOf(d)}
                      onOpen={() => { setLightboxIndex(i); setLightboxOpen(true); }} />
                  ))}
                </div>
              </section>
            )}
            <DetailList className="!grid-cols-1" items={[
              ...(d.target_vehicle_label ? [{ label: 'Trading towards', value: d.target_vehicle_label }] : []),
              { label: 'Customer', value: d.customer_name },
              { label: 'Customer expects', value: d.expected_price ? formatPrice(d.expected_price) : null, tabular: true },
              { label: 'Auto estimate', value: d.indicative_low ? `${formatPrice(d.indicative_low)}–${formatPrice(d.indicative_high)}` : null, tabular: true },
              { label: 'Your offer', value: d.offered_value ? formatPrice(d.offered_value) : null, tabular: true },
              ...(d.offered_value && d.offer_valid_until ? [{ label: d.status === 'Expired' ? 'Expired' : 'Expires', value: formatDateTime(d.offer_valid_until), tabular: true }] : []),
            ]} />
          </div>
        )}
      </Modal>

      <Modal open={Boolean(offerTarget)} onClose={() => setOfferTarget(null)} size="sm" title="Make offer" dismissible={!submitting}
        description={offerTarget ? `${nameOf(offerTarget)} — ${offerTarget.condition_rating}` : ''}
        onSubmit={(e) => { e.preventDefault(); handleSubmitOffer(); }}
        footer={(
          <>
            <SlantButton type="button" variant="outline" arrow={false} onClick={() => setOfferTarget(null)} disabled={submitting}>Cancel</SlantButton>
            <SlantButton type="submit" loading={submitting} loadingLabel="Submitting…">Submit offer</SlantButton>
          </>
        )}>
        {offerTarget && (
          <div className="space-y-4">
            {offerTarget.indicative_low && (
              <p className="text-sm text-ink-muted">System estimate <span className="ae-tabular font-semibold text-ink">{formatPrice(offerTarget.indicative_low)}–{formatPrice(offerTarget.indicative_high)}</span></p>
            )}
            <FormField label="Offered value (USD)" required error={submitError}>
              <input id="tradeinspage-offered-value" type="number" min="0" step="0.01" value={offeredValue} autoFocus className="input"
                placeholder="e.g. 9500.00" aria-invalid={Boolean(submitError)}
                onChange={(e) => setOfferedValue(e.target.value)} onBlur={(e) => setOfferedValue(moneyInputValue(e.target.value))} />
            </FormField>
            <FormField label="Staff notes (optional)" hint="Visible to the customer.">
              <textarea id="tradeinspage-staff-notes-optional" value={staffNotes} onChange={(e) => setStaffNotes(e.target.value)} rows={3}
                className="input resize-none" placeholder="e.g. Offer includes the new tyres you mentioned" />
            </FormField>
          </div>
        )}
      </Modal>

      <Lightbox open={lightboxOpen && Boolean(d?.images?.length)} index={lightboxIndex}
        images={(d?.images || []).map((img, i) => ({
          src: presetUrl(img.image_url, 'lightbox', 2400), srcSet: presetSrcSet(img.image_url, 'lightbox'), alt: `Trade-in photo ${i + 1}`,
        }))}
        onIndexChange={setLightboxIndex} onClose={() => setLightboxOpen(false)} />

      <Toast open={Boolean(successMessage)} tone="success" onClose={() => setSuccessMessage(null)}>{successMessage}</Toast>
    </div>
  );
}
