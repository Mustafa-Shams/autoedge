/**
 * ReservationsPage — full implementation per spec 8.
 * List with status badges (Active/Converted/Cancelled/Expired),
 * countdown timer for Active ones, cancel button with ConfirmDialog,
 * links to receipt.
 */
import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as storeApi from '../../api/storeApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { formatDisplayPrice, formatPrice } from '../../utils/formatters';
import BackButton from '../../components/common/BackButton';
import { formatAccountCountdown, formatAccountDate } from '../../utils/accountDates';
import { VehicleName, VehicleThumb } from '../../components/account/VehicleSummary';
import { Alert, Icons, SlantButton } from '../../ui/kit';

const STATUS_FILTERS = [
  { value: '', label: 'All Reservations' },
  { value: 'Active', label: 'Active' },
  { value: 'Converted', label: 'Converted' },
  { value: 'Cancelled', label: 'Cancelled' },
  { value: 'Expired', label: 'Expired' },
];

export default function ReservationsPage() {
  const navigate = useNavigate();
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Cancel dialog
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  // Countdown timer
  const [now, setNow] = useState(Date.now());

  // Tick the countdown every minute
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchReservations = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const res = await storeApi.getReservations(params);
      setReservations(res.data.items || res.data.reservations || res.data || []);
    } catch {
      setError('Failed to load reservations.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchReservations();
  }, [fetchReservations]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setCancelError('');

    try {
      await storeApi.cancelReservation(cancelTarget.reservation_id);
      setCancelTarget(null);
      await fetchReservations();
    } catch (err) {
      const detail = err.response?.data?.detail || 'Failed to cancel reservation.';
      setCancelError(detail);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage text="Loading reservations…" />;

  if (error && reservations.length === 0) {
    return (
      <div>
        <h1 className="mb-2">My Reservations</h1>
        <Alert tone="error" className="mt-4" actions={<button type="button" className="ae-link font-semibold" onClick={() => fetchReservations()}>Retry</button>}>{error}</Alert>
      </div>
    );
  }

  return (
    <div>
      <BackButton fallback="/account" label="Back to Account" className="mb-4" />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1>My Reservations</h1>
          <p className="text-text-secondary text-sm mt-1">
            View and manage your vehicle reservations
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 bg-bg-elevated border border-bg-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus"
        >
          {STATUS_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
      </div>

      {reservations.length === 0 ? (
        <EmptyState
          title="No reservations"
          description={statusFilter
            ? `No ${statusFilter.toLowerCase()} reservations found.`
            : "You haven't reserved any vehicles yet. Browse our inventory to find your dream car!"}
          action={() => navigate('/cars')}
          actionLabel="Browse Cars"
        />
      ) : (
        <div className="space-y-4">
          {reservations.map((res) => {
            const isActive = res.status === 'Active';
            const countdown = isActive ? formatAccountCountdown(res.expires_at) : null;
            // One primary action per card: Complete purchase (active), My purchases (converted), otherwise the receipt.
            const primary = isActive
              ? { to: `/account/checkout/${res.vehicle_id}?reservation=${res.reservation_id}`, label: 'Complete purchase' }
              : res.status === 'Converted' ? { to: '/account/purchases', label: 'My purchases' }
                : { to: `/account/receipts/reservation/${res.reservation_id}`, label: 'View Receipt' };
            const details = [
              ['Deposit', formatPrice(res.deposit_amount)],
              res.vehicle?.price && ['Car price', formatDisplayPrice(res.vehicle.price)],
              ['Reserved', formatAccountDate(res.created_at)],
              res.hold_days && ['Hold', `${res.hold_days} days`],
              res.expires_at && ['Expires', formatAccountDate(res.expires_at)],
            ].filter(Boolean);

            return (
              <article key={res.reservation_id} className="rounded-ae border border-line p-5">
                <div className="flex items-start gap-4">
                  <VehicleThumb vehicleId={res.vehicle_id} vehicle={res.vehicle} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold"><VehicleName vehicleId={res.vehicle_id} vehicle={res.vehicle} /></h3>
                      <StatusBadge status={res.status} />
                    </div>
                    {isActive && countdown && (
                      <p className={`mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium ${countdown.expired ? 'text-danger' : 'text-ink'}`}>
                        <Icons.Clock className="h-4 w-4 shrink-0" />
                        {countdown.expired ? 'Expiring soon…' : `${countdown.text} remaining`}
                      </p>
                    )}
                  </div>
                </div>

                {/* Details */}
                <dl className="mt-4 grid gap-x-6 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
                  {details.map(([label, value]) => (
                    <div key={label} className="flex items-baseline justify-between gap-3 border-b border-line py-2 text-sm">
                      <dt className="text-ink-muted">{label}</dt><dd className="ae-tabular font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <SlantButton as={Link} to={primary.to}>{primary.label}</SlantButton>
                  {isActive && (
                    <SlantButton variant="outline" arrow={false} onClick={() => { setCancelTarget(res); setCancelError(''); }}>
                      Cancel Reservation
                    </SlantButton>
                  )}
                  {primary.label !== 'View Receipt' && (
                    <Link to={`/account/receipts/reservation/${res.reservation_id}`} className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold">View Receipt</Link>
                  )}
                  {res.deal_id && <Link className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold" to={`/account/deals/${res.deal_id}`}>Deal #{res.deal_id}</Link>}
                  {res.vehicle && <Link to={`/cars/${res.vehicle_id}`} className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold">View Car</Link>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Cancel confirmation dialog */}
      <ConfirmDialog
        isOpen={!!cancelTarget}
        onClose={() => {
          setCancelTarget(null);
          setCancelError('');
        }}
        onConfirm={handleCancel}
        title="Cancel Reservation?"
        message={
          cancelTarget ? (
            <>
              {cancelError && (
                <span className="block mb-2 text-status-cancelled">{cancelError}</span>
              )}
              Are you sure you want to cancel your reservation for{' '}
              <strong>
                <VehicleName vehicleId={cancelTarget.vehicle_id} vehicle={cancelTarget.vehicle} />
              </strong>?
              {' '}A 10% cancellation fee applies. You'll receive approximately{' '}
              <strong>{formatPrice(parseFloat(cancelTarget.deposit_amount) * 0.9)}</strong>{' '}
              back to your AutoEdge Demo Bank account.
            </>
          ) : ''
        }
        confirmLabel="Cancel Reservation"
        cancelLabel="Keep Reservation"
        variant="danger"
        isLoading={cancelling}
      />
    </div>
  );
}
