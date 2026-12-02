import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import * as storeApi from '../../api/storeApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import BackButton from '../../components/common/BackButton';
import { Alert, Input, Modal, SlantButton, VinInput } from '../../ui/kit';
import { VIN_MESSAGE, isValidVin, normaliseVin } from '../../utils/vin';
import { safeServiceReturn, withCar } from '../../utils/serviceReturn';

const CARD_LINK = 'ae-link inline-flex min-h-[44px] items-center font-semibold';

export default function GaragePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // From the service booking flow: open "Add a car" at once and go back to the booking with the new car chosen.
  const returnTo = safeServiceReturn(searchParams.get('return'));
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal states
  const [showModal, setShowModal] = useState(() => Boolean(returnTo) && searchParams.get('add') === '1');
  const [editingCar, setEditingCar] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Form state
  const [form, setForm] = useState({
    make: '', model: '', year: '', color: '', plate_number: '', vin_number: '',
  });
  const [formError, setFormError] = useState('');

  const fetchCars = async () => {
    try {
      setLoading(true);
      const res = await storeApi.getGarage();
      setCars(res.data);
    } catch {
      setError('Failed to load your garage.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCars(); }, []);

  const openAdd = () => {
    setEditingCar(null);
    setForm({ make: '', model: '', year: '', color: '', plate_number: '', vin_number: '' });
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (car) => {
    setEditingCar(car);
    setForm({
      make: car.make || '',
      model: car.model || '',
      year: car.year?.toString() || '',
      color: car.color || '',
      plate_number: car.plate_number || '',
      vin_number: car.vin_number || '',
    });
    setFormError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.make.trim() || !form.model.trim() || !form.year) {
      setFormError('Make, model, and year are required.');
      return;
    }
    const yearNum = parseInt(form.year, 10);
    if (isNaN(yearNum) || yearNum < 1900 || yearNum > 2030) {
      setFormError('Please enter a valid year (1900–2030).');
      return;
    }

    const vin = normaliseVin(form.vin_number);
    const fromPurchase = Boolean(editingCar?.source_sale_id && editingCar.vin_number);
    if (vin && !fromPurchase && !isValidVin(vin)) {
      setFormError(VIN_MESSAGE);
      return;
    }

    setSaving(true);
    const payload = {
      make: form.make.trim(),
      model: form.model.trim(),
      year: yearNum,
      color: form.color.trim() || null,
      plate_number: form.plate_number.trim() || null,
      vin_number: vin || null,  // optional; same rule as the server (utils/vin.js)
    };

    try {
      if (editingCar) {
        await storeApi.updateGarageCar(editingCar.cv_id, payload);
      } else {
        const added = await storeApi.addGarageCar(payload);
        if (returnTo && added?.data?.cv_id) {
          navigate(withCar(returnTo, added.data.cv_id));
          return;
        }
      }
      setShowModal(false);
      fetchCars();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setFormError(Array.isArray(detail) ? detail.map((d) => d.msg).join(' ') : detail || 'Failed to save vehicle.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await storeApi.deleteGarageCar(deleteTarget.cv_id);
      setDeleteTarget(null);
      fetchCars();
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to remove vehicle.';
      setDeleteTarget(null);
      setError(msg);
      setTimeout(() => setError(''), 5000);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading your garage…" />;

  return (
    <div>
      <BackButton fallback="/account" label="Back to Account" className="mb-4" />
      {returnTo && (
        <Alert tone="info" className="mb-6">
          Add the car you want serviced. After saving it you go straight back to your service booking.
          {' '}<Link to={returnTo} className="ae-link font-semibold">Back to the booking</Link>
        </Alert>
      )}
      {/* Header */}
      <div className="ae-page-head">
        <div>
          <h1>My Garage</h1>
          <p className="text-sm text-text-secondary mt-1">
            Manage your vehicles. You need at least one car to book a service.
          </p>
        </div>
        <div><SlantButton onClick={openAdd}>Add Vehicle</SlantButton></div>
      </div>

      {/* Error banner */}
      {error && (
        <Alert tone="error" className="mb-4" actions={<button type="button" className="ae-link font-semibold" onClick={() => fetchCars()}>Retry</button>}>{error}</Alert>
      )}

      {/* Cars list (a failed load shows only the error Alert above) */}
      {error && cars.length === 0 ? null : cars.length === 0 ? (
        <EmptyState
          icon={
            <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125M3.375 14.25h10.5" />
            </svg>
          }
          title="No vehicles yet"
          description="Add a vehicle to your garage to book services."
          action={openAdd}
          actionLabel="Add Your First Vehicle"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cars.map((car) => (
            <div
              key={car.cv_id}
              className="bg-bg-card border border-bg-border rounded-ae p-5 hover:border-accent-blue/30 transition-colors"
            >
              {/* Car icon */}
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 bg-accent-blue/10 rounded-ae flex items-center justify-center">
                  <svg className="w-5 h-5 text-accent-blue" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125M3.375 14.25h10.5" />
                  </svg>
                </div>
                {car.source_sale_id && (
                  <span className="text-[10px] font-medium px-2 py-0.5 bg-status-available/20 text-status-available rounded-full">
                    Purchased
                  </span>
                )}
              </div>

              {/* Details */}
              <h3 className="text-base font-semibold text-text-primary">
                {car.year} {car.make} {car.model}
              </h3>
              <div className="mt-2 space-y-1">
                {car.color && (
                  <p className="text-xs text-text-secondary flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-bg-elevated border border-bg-border inline-block" />
                    {car.color}
                  </p>
                )}
                {car.plate_number && (
                  <p className="text-xs text-text-secondary">
                    Plate: <span className="font-mono text-text-primary">{car.plate_number}</span>
                  </p>
                )}
                {car.vin_number && (
                  <p className="text-xs text-ink-muted">
                    VIN: <span className="ae-tabular font-mono text-ink">{car.vin_number}</span>
                  </p>
                )}
              </div>

              {/* Active booking badge */}
              {car.has_active_booking && (
                <div className="mt-3 px-2 py-1 bg-accent-blue/10 border border-accent-blue/20 rounded-ae">
                  <p className="text-[11px] text-accent-blue font-medium">Active service booking</p>
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-3 text-sm">
                {car.traded_in ? <span className="inline-flex min-h-[44px] items-center text-ink-muted">Traded in</span> : <Link className={CARD_LINK} to={`/account/service-bookings/new?car=${car.cv_id}`}>Book service</Link>}
                <Link className={CARD_LINK} to={`/account/service-bookings?car=${car.cv_id}`}>Service history</Link>
                {car.deal_id && <Link className={CARD_LINK} to={`/account/deals/${car.deal_id}`}>Deal #{car.deal_id}</Link>}
                {car.source_sale_id && <Link className={CARD_LINK} to={`/account/purchases#sale-${car.source_sale_id}`}>Purchase receipt</Link>}
              </div>
              {/* Actions */}
              <div className="mt-4 flex items-center gap-2">
                <button
                  disabled={car.traded_in}
                  onClick={() => openEdit(car)}
                  className="flex-1 min-h-[44px] text-xs font-medium text-text-secondary hover:text-text-primary bg-bg-elevated hover:bg-bg-border rounded-ae transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={() => setDeleteTarget(car)}
                  disabled={car.has_history || car.traded_in}
                  className="flex-1 min-h-[44px] text-xs font-medium text-status-cancelled hover:text-status-cancelled/80 bg-status-cancelled/10 hover:bg-status-cancelled/20 rounded-ae transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  title={car.has_history || car.traded_in ? 'Kept for purchase, trade-in or service history' : 'Remove vehicle'}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit dialog (kit Modal) */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={editingCar ? 'Edit Vehicle' : 'Add Vehicle'} eyebrow="Garage"
        size="md" onSubmit={handleSubmit} dismissible={!saving} escClose={!saving}
        footer={(
          <>
            <SlantButton variant="outline" arrow={false} onClick={() => setShowModal(false)}>Cancel</SlantButton>
            <SlantButton type="submit" loading={saving} loadingLabel="Saving…">{editingCar ? 'Save Changes' : 'Add Vehicle'}</SlantButton>
          </>
        )}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Input id="garagepage-make" label="Make" required value={form.make} placeholder="e.g. Toyota"
            onChange={(e) => setForm((f) => ({ ...f, make: e.target.value }))} />
          <Input id="garagepage-model" label="Model" required value={form.model} placeholder="e.g. Corolla"
            onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))} />
          <Input id="garagepage-year" type="number" label="Year" required value={form.year} placeholder="e.g. 2022" min="1900" max="2030"
            onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
            error={formError.startsWith('Please enter a valid year') ? formError : undefined} />
          <Input id="garagepage-color" label="Colour" optional value={form.color} placeholder="e.g. Silver"
            onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))} />
          <Input id="garagepage-plate-number" label="Plate Number" optional value={form.plate_number} placeholder="e.g. ABC-1234"
            onChange={(e) => setForm((f) => ({ ...f, plate_number: e.target.value }))} />
          <VinInput id="garagepage-vin-number" label="VIN" optional value={form.vin_number}
            readOnly={Boolean(editingCar?.source_sale_id && editingCar.vin_number)}
            hint={editingCar?.source_sale_id && editingCar.vin_number ? 'Set from your purchase; it cannot be changed.'
              : 'Find it in your registration book, or on the corner of the dashboard, seen through the windscreen.'}
            onValueChange={(vin) => setForm((f) => ({ ...f, vin_number: vin }))} />
        </div>
        {formError && !formError.startsWith('Please enter a valid year') && <Alert tone="error" className="mt-5">{formError}</Alert>}
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove Vehicle"
        message={deleteTarget ? `Remove "${deleteTarget.year} ${deleteTarget.make} ${deleteTarget.model}" from your garage? This cannot be undone.` : ''}
        confirmLabel="Remove"
        variant="danger"
        isLoading={deleting}
      />
    </div>
  );
}
