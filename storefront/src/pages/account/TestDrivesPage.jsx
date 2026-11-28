/**
 * TestDrivesPage — full implementation per spec 7.3 and 11.4.
 * List of test drives with status badges, countdown for Requested,
 * cancel button, vehicle info, scheduled date/time.
 */
import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import * as storeApi from '../../api/storeApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import BackButton from '../../components/common/BackButton';
import { formatAccountDate, formatAccountRelative } from '../../utils/accountDates';
import { VehicleName, VehicleThumb } from '../../components/account/VehicleSummary';
import { Alert, Badge, Icons, SlantButton } from '../../ui/kit';

const STATUS_FILTERS = [
  { value: '', label: 'All Test Drives' },
  { value: 'Requested', label: 'Requested' },
  { value: 'Scheduled', label: 'Scheduled' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Cancelled', label: 'Cancelled' },
  { value: 'Expired', label: 'Expired' },
];

export default function TestDrivesPage() {
  const navigate = useNavigate();
  const [allRecords, setTestDrives] = useState([]);
  const [params] = useSearchParams();
  const record = params.get('id');
  const testDrives = record ? allRecords.filter(item => String(item.test_drive_id) === record) : allRecords;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Cancel dialog
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const fetchTestDrives = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (statusFilter) params.status_filter = statusFilter;
      const res = await storeApi.getTestDrives(params);
      setTestDrives(Array.isArray(res.data) ? res.data : res.data.items || []);
    } catch {
      setError('Failed to load test drives.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchTestDrives();
  }, [fetchTestDrives]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setCancelError('');
    try {
      await storeApi.cancelTestDrive(cancelTarget.test_drive_id);
      setCancelTarget(null);
      await fetchTestDrives();
    } catch (err) {
      const detail = err.response?.data?.detail || 'Failed to cancel test drive.';
      setCancelError(detail);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner fullPage text="Loading test drives…" />;

  if (error && testDrives.length === 0) {
    return (
      <div>
        <h1 className="mb-2">My Test Drives</h1>
          {record && <Link className="underline" to="/account/test-drives">View all test drives</Link>}
        <Alert tone="error" className="mt-4" actions={<button type="button" className="ae-link font-semibold" onClick={() => fetchTestDrives()}>Retry</button>}>{error}</Alert>
      </div>
    );
  }

  return (
    <div>
      <BackButton fallback="/account" label="Back to Account" className="mb-4" />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1>My Test Drives</h1>
          <p className="text-text-secondary text-sm mt-1">
            View and manage your test drive requests
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-bg-elevated border border-bg-border rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus"
          >
            {STATUS_FILTERS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
          <button
            onClick={() => navigate('/cars')}
            className="px-4 py-1.5 bg-accent-blue-strong hover:bg-accent-blue-strong-hover text-white text-sm font-medium rounded-lg transition-colors"
          >
            Book New
          </button>
        </div>
      </div>

      {testDrives.length === 0 ? (
        <EmptyState
          title="No test drives"
          description={
            statusFilter
              ? `No ${statusFilter.toLowerCase()} test drives found.`
              : "You haven't requested any test drives yet. Browse our inventory and book a test drive!"
          }
          action={() => navigate('/cars')}
          actionLabel="Browse Cars"
        />
      ) : (
        <div className="space-y-4">
          {testDrives.map((td) => {
            const canCancel = td.status === 'Requested' || td.status === 'Scheduled';
            const declined = td.notes && td.notes.includes('[Declined]');
            const details = [
              ['Date', formatAccountDate(td.scheduled_date)],
              td.scheduled_time && ['Time', td.scheduled_time],
              ['Requested', td.booking_date ? formatAccountRelative(td.booking_date) : '—'],
            ].filter(Boolean);

            return (
              <article key={td.test_drive_id} className="rounded-ae border border-line p-5">
                <div className="flex items-start gap-4">
                  <VehicleThumb vehicleId={td.vehicle_id} vehicle={td.vehicle} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold"><VehicleName vehicleId={td.vehicle_id} vehicle={td.vehicle} /></h3>
                      <StatusBadge status={td.status} />
                      {td.source === 'Online' && <Badge tone="neutral" icon={false}>Online</Badge>}
                    </div>
                    {td.status === 'Requested' && td.expires_at && (
                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-ink">
                        <Icons.Clock className="h-4 w-4 shrink-0" />Awaiting confirmation · Expires {formatAccountRelative(td.expires_at)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Details */}
                <dl className="mt-4 grid gap-x-6 border-t border-line sm:grid-cols-3">
                  {details.map(([label, value]) => (
                    <div key={label} className="flex items-baseline justify-between gap-3 border-b border-line py-2 text-sm">
                      <dt className="text-ink-muted">{label}</dt><dd className="ae-tabular font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>

                {td.notes && !td.notes.startsWith('[Declined]') && (
                  <p className="mt-3 text-sm italic text-ink-muted">{td.notes}</p>
                )}
                {declined && <Alert tone="error" className="mt-3">{td.notes.replace('[Declined] ', 'Reason: ')}</Alert>}

                {/* Actions: View Car is the primary action; Cancel is secondary */}
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                  {td.vehicle && <SlantButton as={Link} to={`/cars/${td.vehicle_id}`}>View Car</SlantButton>}
                  {canCancel && (
                    <SlantButton variant="outline" arrow={false} onClick={() => { setCancelTarget(td); setCancelError(''); }}>Cancel</SlantButton>
                  )}
                  {td.deal_id && <Link className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold" to={`/account/deals/${td.deal_id}`}>Deal #{td.deal_id}</Link>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Cancel confirmation */}
      <ConfirmDialog
        isOpen={!!cancelTarget}
        onClose={() => {
          setCancelTarget(null);
          setCancelError('');
        }}
        onConfirm={handleCancel}
        title="Cancel Test Drive?"
        message={
          cancelTarget ? (
            <>
              {cancelError && (
                <span className="block mb-2 text-status-cancelled">{cancelError}</span>
              )}
              Are you sure you want to cancel your test drive for{' '}
              <strong>
                <VehicleName vehicleId={cancelTarget.vehicle_id} vehicle={cancelTarget.vehicle} />
              </strong>{' '}
              on <strong>{formatAccountDate(cancelTarget.scheduled_date)}</strong>
              {cancelTarget.scheduled_time ? ` at ${cancelTarget.scheduled_time}` : ''}?
            </>
          ) : ''
        }
        confirmLabel="Cancel Test Drive"
        cancelLabel="Keep Test Drive"
        variant="danger"
        isLoading={cancelling}
      />
    </div>
  );
}
