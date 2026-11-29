import { Link, useSearchParams } from "react-router-dom";
/**
 * ServiceBookingsStaffPage — Staff view for online service bookings.
 *
 * Spec 7.8, 9.1:
 * - Manager & receptionist see all bookings
 * - Technicians see only bookings assigned to them
 * - "Booked" bookings can be confirmed (assign technician → creates ServiceJob)
 * - Status filter tabs: All / Booked / Confirmed / In Progress / Completed / Cancelled
 * - Paginated table with booking details
 * Phase 9c: same requests, filters, roles and confirm flow; kit table, kit drawer for details, kit dialog for the
 * confirmation, toast, shared dates ("Dec 3, 2026 at 9:00 AM") and money.
 */
import { useState, useEffect, useCallback } from 'react';
import { getServiceBookings, confirmServiceBooking } from '../../api/serviceBookingsApi';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../hooks/useAuth';
import { RefreshCw, CheckCircle, Wrench } from 'lucide-react';
import { Alert, Button, DataTable, Drawer, Modal, Pagination, SlantButton, Toast, rangeText } from '../../ui/kit';
import { formatCurrencyOrDash as formatPrice, formatDateTime, formatTime } from '../../utils/formatters';
import { dateAtTime, emptyText, loadErrorText } from '../../utils/listText';
import PageHeader from '../../components/common/PageHeader';
import FilterBar from '../../components/common/FilterBar';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import DetailList from '../../components/common/DetailList';
import FormField from '../../components/common/FormField';

const STATUS_TABS = [
  { key: null, label: 'All' },
  { key: 'Booked', label: 'Booked' },
  { key: 'Confirmed', label: 'Confirmed' },
  { key: 'In Progress', label: 'In Progress' },
  { key: 'Completed', label: 'Completed' },
  { key: 'Cancelled', label: 'Cancelled' },
];

const chip = (on) => `inline-flex min-h-[40px] items-center whitespace-nowrap rounded-ae-sm border px-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
  on ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink hover:border-ink'}`;

export default function ServiceBookingsStaffPage() {
  const { role } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  const [statusFilter, setStatusFilter] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [technicians, setTechnicians] = useState([]);
  const [techLoading, setTechLoading] = useState(false);
  const [selectedTechId, setSelectedTechId] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState(null);

  const [successMessage, setSuccessMessage] = useState(null);
  const [detailBooking, setDetailBooking] = useState(null);

  const [params] = useSearchParams();
  const recordId = params.get("id");
  useEffect(() => {
    let current = true;
    if (recordId) axiosInstance.get(`/api/v1/service-bookings/${recordId}`).then(({data}) => {
      if (current) setDetailBooking(data);
    }).catch(() => { if (current) setActionError(loadErrorText('this booking')); });
    return () => { current = false; };
  }, [recordId]);

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = { page, page_size: pageSize };
      if (statusFilter) params.status_filter = statusFilter;
      const res = await getServiceBookings(params);
      setBookings(res.data.items || []);
      setTotal(res.data.total || 0);
    } catch {
      setError(loadErrorText('service bookings'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleFilterChange = (key) => {
    setStatusFilter(key);
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const canConfirm = (b) => b.status === 'Booked' && ['manager', 'receptionist'].includes(role);

  const openConfirmModal = async (booking) => {
    setConfirmTarget(booking);
    setSelectedTechId('');
    setConfirmError(null);
    setTechLoading(true);
    try {
      // All technicians are listed; the required specialty is shown so staff can pick, and the backend validates.
      const res = await axiosInstance.get('/api/v1/public/technicians');
      setTechnicians(res.data || []);
    } catch {
      setConfirmError('Failed to load technicians.');
    } finally {
      setTechLoading(false);
    }
  };

  const closeConfirmModal = () => {
    setConfirmTarget(null);
    setSelectedTechId('');
    setConfirmError(null);
  };

  const handleConfirm = async () => {
    if (!selectedTechId) {
      setConfirmError('Please select a technician.');
      return;
    }
    try {
      setConfirming(true);
      setConfirmError(null);
      await confirmServiceBooking(confirmTarget.booking_id, { technician_id: parseInt(selectedTechId) });
      setSuccessMessage(`Booking #${confirmTarget.booking_id} confirmed — technician assigned, service job created.`);
      closeConfirmModal();
      await fetchBookings();
    } catch (err) {
      setConfirmError(err.response?.data?.detail || 'Failed to confirm booking.');
    } finally {
      setConfirming(false);
    }
  };

  const columns = [
    { key: 'customer', label: 'Booking', primary: true, render: (b) => (
      <span className="block min-w-0">
        <span className="block font-semibold text-ink">{b.customer_name || '—'}</span>
        <span className="ae-tabular block text-xs text-ink-muted">#{b.booking_id}{b.customer_phone ? ` · ${b.customer_phone}` : ''}</span>
      </span>
    ) },
    { key: 'vehicle', label: 'Vehicle', render: (b) => (
      <span className="block min-w-0">
        <span className="block max-w-[11rem] truncate text-ink" title={b.vehicle_label || undefined}>{b.vehicle_label || '—'}</span>
        {b.vehicle_plate && <span className="block text-xs text-ink-muted">{b.vehicle_plate}</span>}
      </span>
    ) },
    { key: 'service', label: 'Service', render: (b) => (
      <span className="block min-w-0">
        <span className="block max-w-[10rem] truncate text-ink" title={b.service_type_name || undefined}>{b.service_type_name || '—'}</span>
        {b.required_specialty && <span className="block text-xs text-ink-muted">Requires: {b.required_specialty}</span>}
      </span>
    ) },
    { key: 'when', label: 'Date & time', nowrap: true, render: (b) => (
      <span className="ae-tabular block">{dateAtTime(b.booking_date)}<span className="block text-xs text-ink-muted">{b.time_slot ? formatTime(b.time_slot) : '—'}</span></span>
    ) },
    { key: 'technician', label: 'Technician', hideNarrow: true, render: (b) => b.technician_name || <span className="text-ink-muted">Unassigned</span> },
    { key: 'fee', label: 'Fee', align: 'right', nowrap: true, hideNarrow: true, render: (b) => formatPrice(b.fee_amount) },
    { key: 'status', label: 'Status', render: (b) => <StatusBadge status={b.status} /> },
    { key: 'action', label: 'Action', render: (b) => (
      canConfirm(b) ? (
        <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          <Button size="sm" className="whitespace-nowrap" onClick={() => openConfirmModal(b)} aria-label={`Confirm booking #${b.booking_id}`}
            icon={<CheckCircle aria-hidden="true" className="h-4 w-4" />}>Confirm</Button>
        </span>
      ) : b.service_job_id ? <span className="ae-tabular whitespace-nowrap text-sm text-ink-muted">Job #{b.service_job_id}</span> : <span className="text-ink-muted">—</span>
    ) },
  ];

  const d = detailBooking;
  const c = confirmTarget;
  return (
    <div>
      <PageHeader eyebrow="Service" title="Service bookings"
        description={role === 'technician' ? 'Your assigned service bookings' : 'Manage online service bookings from customers'}
        actions={<Button variant="outline" size="sm" onClick={fetchBookings} disabled={loading} icon={<RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}>Refresh</Button>} />

      <FilterBar>
        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button key={tab.label} type="button" aria-pressed={statusFilter === tab.key} className={chip(statusFilter === tab.key)}
              onClick={() => handleFilterChange(tab.key)}>{tab.label}</button>
          ))}
        </div>
      </FilterBar>

      {actionError && <Alert tone="error" className="mb-4" onDismiss={() => setActionError(null)}>{actionError}</Alert>}

      {loading ? <LoadingSpinner message="Loading service bookings…" rows={6} />
        : error ? <ErrorState message={error} onRetry={fetchBookings} />
          : bookings.length === 0 ? <EmptyState {...emptyText('service bookings', { filter: Boolean(statusFilter), firstTime: {
              title: 'No service bookings yet',
              message: role === 'technician' ? 'No bookings have been assigned to you yet.' : 'No online service bookings have been made yet.' } })} />
            : (
              <DataTable caption="Service bookings" columns={columns} rows={bookings} rowKey={(b) => b.booking_id} minTableWidth={760}
                onRowClick={(b) => setDetailBooking(b)} rowLabel={(b) => `View booking #${b.booking_id} for ${b.customer_name}`}
                footer={(
                  <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                    <span className="ae-tabular text-sm text-ink-muted">{rangeText(page, pageSize, total, 'bookings')}</span>
                    <Pagination page={page} pages={totalPages} onChange={setPage} />
                  </div>
                )} />
            )}

      <Drawer open={Boolean(d)} onClose={() => setDetailBooking(null)} title={d ? `Booking #${d.booking_id}` : ''}
        footer={d && canConfirm(d) ? (
          <SlantButton className="w-full justify-center" onClick={() => { setDetailBooking(null); openConfirmModal(d); }}>Confirm this booking</SlantButton>
        ) : undefined}>
        {d && (
          <div className="space-y-5">
            <StatusBadge status={d.status} />
            <section aria-label="Customer">
              <p className="ae-label mb-1 text-ink-muted">Customer</p>
              <DetailList className="!grid-cols-1" items={[
                { label: 'Name', value: d.customer_name }, { label: 'Email', value: d.customer_email }, { label: 'Phone', value: d.customer_phone },
              ]} />
            </section>
            <section aria-label="Vehicle">
              <p className="ae-label mb-1 text-ink-muted">Vehicle</p>
              <DetailList className="!grid-cols-1" items={[
                { label: 'Vehicle', value: d.vehicle_label }, { label: 'Colour', value: d.vehicle_color }, { label: 'Plate', value: d.vehicle_plate },
              ]} />
            </section>
            <section aria-label="Service">
              <p className="ae-label mb-1 text-ink-muted">Service</p>
              <DetailList className="!grid-cols-1" items={[
                { label: 'Service', value: d.service_type_name },
                { label: 'Required specialty', value: d.required_specialty },
                { label: 'When', value: dateAtTime(d.booking_date, d.time_slot), tabular: true },
                { label: 'Technician', value: d.technician_name || 'Not yet assigned' },
                { label: 'Booking fee', value: formatPrice(d.fee_amount), tabular: true },
                { label: 'Created', value: formatDateTime(d.created_at), tabular: true },
                ...(d.updated_at ? [{ label: 'Updated', value: formatDateTime(d.updated_at), tabular: true }] : []),
              ]} />
            </section>
            {d.notes && (
              <section aria-label="Customer notes">
                <p className="ae-label mb-1 text-ink-muted">Customer notes</p>
                <p className="whitespace-pre-wrap text-sm text-ink">{d.notes}</p>
              </section>
            )}
            {d.service_job_id && (
              <Link to={`/service/${d.service_job_id}/edit`} className="ae-link inline-flex items-center gap-2 text-sm font-semibold">
                <Wrench aria-hidden="true" className="h-4 w-4" />View job #{d.service_job_id}
              </Link>
            )}
          </div>
        )}
      </Drawer>

      <Modal open={Boolean(c)} onClose={closeConfirmModal} size="md" title="Confirm service booking" dismissible={!confirming}
        description={c ? `Assign a technician to booking #${c.booking_id}. This will create a service job and update the booking status to Confirmed.` : ''}
        onSubmit={(e) => { e.preventDefault(); handleConfirm(); }}
        footer={(
          <>
            <SlantButton type="button" variant="outline" arrow={false} onClick={closeConfirmModal} disabled={confirming}>Cancel</SlantButton>
            <SlantButton type="submit" disabled={!selectedTechId} loading={confirming} loadingLabel="Confirming…">Confirm booking</SlantButton>
          </>
        )}>
        {c && (
          <div className="space-y-5">
            <DetailList className="!grid-cols-1" items={[
              { label: 'Customer', value: c.customer_name }, { label: 'Vehicle', value: c.vehicle_label },
              { label: 'Service', value: c.service_type_name },
              ...(c.required_specialty ? [{ label: 'Required specialty', value: c.required_specialty }] : []),
              { label: 'Date & time', value: dateAtTime(c.booking_date, c.time_slot), tabular: true },
              { label: 'Fee', value: formatPrice(c.fee_amount), tabular: true },
            ]} />
            {techLoading ? <LoadingSpinner inline message="Loading technicians…" /> : (
              <FormField label="Assign technician" required error={confirmError}
                hint={c.required_specialty ? `Must have the "${c.required_specialty}" specialty.` : undefined}>
                <select value={selectedTechId} onChange={(e) => setSelectedTechId(e.target.value)} className="input" aria-invalid={Boolean(confirmError)}>
                  <option value="">Choose a technician</option>
                  {technicians.map((t) => <option key={t.user_id} value={t.user_id}>{t.full_name}</option>)}
                </select>
              </FormField>
            )}
            {c.notes && (
              <section aria-label="Customer notes">
                <p className="ae-label mb-1 text-ink-muted">Customer notes</p>
                <p className="text-sm text-ink">{c.notes}</p>
              </section>
            )}
          </div>
        )}
      </Modal>

      <Toast open={Boolean(successMessage)} tone="success" onClose={() => setSuccessMessage(null)}>{successMessage}</Toast>
    </div>
  );
}
