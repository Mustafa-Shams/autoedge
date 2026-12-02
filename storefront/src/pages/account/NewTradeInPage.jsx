/**
 * NewTradeInPage — submit a trade-in request with vehicle details and 3-8 photos.
 * Spec 7.7: indicative estimate shown after submit.
 */
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { createTradeIn } from '../../api/storeApi';
import { getVehicleDetail } from '../../api/publicApi';
import ImageUploader from '../../components/forms/ImageUploader';
import BackButton from '../../components/common/BackButton';
import { formatPrice } from '../../utils/formatters';
import { VehicleName } from '../../components/account/VehicleSummary';
import { Alert, Icons, Input, Select, SlantButton, Textarea, VinInput } from '../../ui/kit';
import { VIN_MESSAGE, isValidVin } from '../../utils/vin';

const CONDITION_OPTIONS = ['Excellent', 'Good', 'Fair', 'Poor'];
const CURRENT_YEAR = new Date().getFullYear();

export default function NewTradeInPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const targetVehicleId = searchParams.get('target') || '';
  const [targetName, setTargetName] = useState('');

  useEffect(() => {
    if (!targetVehicleId) return;
    getVehicleDetail(targetVehicleId)
      .then(({ data }) => setTargetName(`${data.year} ${data.make} ${data.model}`))
      .catch(() => setTargetName(`car #${targetVehicleId}`));
  }, [targetVehicleId]);

  const [form, setForm] = useState({
    target_vehicle_id: targetVehicleId,
    make: '',
    model: '',
    year: '',
    mileage_km: '',
    vin: '',
    color: '',
    condition_rating: '',
    description: '',
    expected_price: '',
  });
  const [images, setImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [vinError, setVinError] = useState('');
  const [result, setResult] = useState(null); // response after successful submit

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!form.make.trim()) return setError('Make is required.');
    if (!form.model.trim()) return setError('Model is required.');
    if (!form.year || form.year < 1900 || form.year > CURRENT_YEAR + 1) return setError('Enter a valid year.');
    if (!form.mileage_km || form.mileage_km < 0) return setError('Enter valid mileage.');
    if (!isValidVin(form.vin)) { setVinError(VIN_MESSAGE); return setError(VIN_MESSAGE); }
    if (!form.condition_rating) return setError('Select a condition rating.');
    if (images.length < 3) return setError('At least 3 photos are required.');
    if (images.length > 8) return setError('Maximum 8 photos allowed.');

    try {
      setSubmitting(true);
      const data = {
        make: form.make.trim(),
        model: form.model.trim(),
        year: parseInt(form.year),
        mileage_km: parseInt(form.mileage_km),
        color: form.color.trim() || null,
        condition_rating: form.condition_rating,
        vin: form.vin,
        description: form.description.trim() || null,
        expected_price: form.expected_price ? parseFloat(form.expected_price) : null,
        image_urls: images,
      };
      if (form.target_vehicle_id) {
        data.target_vehicle_id = parseInt(form.target_vehicle_id);
      }

      const res = await createTradeIn(data);
      setResult(res.data);
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        setError(detail);
      } else if (Array.isArray(detail)) {
        setError(detail.map((d) => d.msg).join('; '));
      } else {
        setError('Failed to submit trade-in request.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Show result after successful submit
  if (result) {
    return (
      <div>
        <h1 className="mb-2 flex items-center gap-3">
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success text-white"><Icons.Check className="h-6 w-6" /></span>
          Trade-In Submitted!
        </h1>
        <p className="text-text-secondary mb-6">
          Your trade-in request for the {result.year} {result.make} {result.model} has been submitted.
        </p>

        <div className="bg-bg-card border border-bg-border rounded-ae p-6 mb-6">
          <h2 className="text-lg font-semibold text-text-primary mb-4">Indicative Estimate</h2>

          {result.indicative_low && result.indicative_high ? (
            <div className="text-center py-4">
              <p className="text-sm text-text-secondary mb-2">Estimated value range:</p>
              <p className="text-3xl font-bold text-accent-blue">
                {formatPrice(result.indicative_low)} — {formatPrice(result.indicative_high)}
              </p>
              <p className="text-xs text-text-muted mt-3">
                This is an informational estimate based on our catalog prices. The actual offer will
                be made by our team after reviewing your photos and vehicle details.
              </p>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-sm text-text-secondary mb-2">
                We will appraise your vehicle after reviewing your photos.
              </p>
              <p className="text-xs text-text-muted mt-2">
                No matching vehicles in our catalog for an automatic estimate.
                Our team will review and provide a personalized offer.
              </p>
            </div>
          )}
        </div>

        <div className="bg-bg-card border border-bg-border rounded-ae p-6 mb-6">
          <h3 className="text-sm font-semibold text-text-primary mb-3">What happens next?</h3>
          <ol className="space-y-2 text-sm text-text-secondary">
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 bg-accent-blue/10 text-accent-blue rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">1</span>
              Our team will review your photos and vehicle details
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 bg-accent-blue/10 text-accent-blue rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">2</span>
              You'll receive an offer with a fair value for your car
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 bg-accent-blue/10 text-accent-blue rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">3</span>
              Accept the offer to use it as credit towards a new purchase
            </li>
          </ol>
        </div>

        {/* Demo note per Article XVIII */}
        <Alert tone="warning" className="mb-6">Demo project — no real money or vehicle transactions involved.</Alert>

        <div className="flex items-center gap-3">
          <SlantButton as={Link} to="/account/trade-ins">View My Trade-Ins</SlantButton>
          <SlantButton as={Link} to="/cars" variant="outline" arrow={false}>Browse Cars</SlantButton>
        </div>
      </div>
    );
  }

  return (
    <div>
      <BackButton fallback="/account/trade-ins" label="Back to Trade-Ins" className="mb-4" />

      <h1 className="mb-2">New Trade-In</h1>
      <p className="text-text-secondary mb-6">Submit your vehicle for a trade-in valuation</p>
      {targetVehicleId && (
        <p className="mb-6 rounded-ae border border-bg-border bg-bg-card p-3 text-sm text-text-secondary">
          Trading towards <span className="font-semibold text-text-primary">{targetName || '…'}</span>. An accepted offer can be credited when you buy this car.
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Vehicle details */}
        <section aria-labelledby="ti-details" className="rounded-ae border border-line p-6 sm:p-8">
          <h2 id="ti-details" className="ae-display text-2xl uppercase">Your vehicle details</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <Input id="trade-make" name="make" label="Make" required value={form.make} onChange={handleChange} placeholder="e.g. Toyota" />
            <Input id="trade-model" name="model" label="Model" required value={form.model} onChange={handleChange} placeholder="e.g. Camry" />
            <Input id="trade-year" type="number" name="year" label="Year" required value={form.year} onChange={handleChange}
              min="1900" max={CURRENT_YEAR + 1} placeholder={String(CURRENT_YEAR)} />
            <Input id="trade-mileage" type="number" name="mileage_km" label="Mileage (km)" required value={form.mileage_km} onChange={handleChange}
              min="0" placeholder="e.g. 50000" />
            <VinInput id="trade-vin" name="vin" required value={form.vin} error={vinError} className="sm:col-span-2"
              hint="Find it in your registration book, or on the corner of the dashboard, seen through the windscreen."
              onValueChange={(vin) => { setVinError(''); setForm((f) => ({ ...f, vin })); }} />
            <Input id="trade-color" name="color" label="Colour" optional value={form.color} onChange={handleChange} placeholder="e.g. Silver" />
            <Select id="trade-condition" name="condition_rating" label="Condition" required value={form.condition_rating} onChange={handleChange}>
              <option value="">Select condition</option>
              {CONDITION_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Textarea id="trade-description" name="description" label="Description" optional rows={3} value={form.description} onChange={handleChange}
              placeholder="Any additional details about your vehicle (maintenance history, modifications, damage, etc.)" className="sm:col-span-2" />
            <Input id="trade-expected-price" type="number" name="expected_price" label="Expected price" optional value={form.expected_price}
              onChange={handleChange} min="0" step="0.01" placeholder="What you hope to get" />
          </div>

          {/* Target vehicle */}
          {form.target_vehicle_id && (
            <Alert tone="info" className="mt-6">
              Trading in towards <VehicleName vehicleId={form.target_vehicle_id} className="font-semibold" />
            </Alert>
          )}
        </section>

        {/* Photos */}
        <section aria-labelledby="ti-photos" className="rounded-ae border border-line p-6 sm:p-8">
          <h2 id="ti-photos" className="ae-display text-2xl uppercase">Vehicle photos</h2>
          <p className="mb-5 mt-2 text-sm text-ink-muted">
            Upload 3-8 clear photos of your vehicle (exterior, interior, odometer, any damage)
          </p>
          <ImageUploader
            images={images}
            onChange={setImages}
            disabled={submitting}
          />
        </section>

        {/* Error */}
        {error && <Alert tone="error">{error}</Alert>}

        {/* Demo note */}
        <Alert tone="warning">Demo project — no real money or vehicle transactions involved.</Alert>

        {/* Submit */}
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
          <SlantButton type="submit" loading={submitting} loadingLabel="Submitting…" disabled={submitting || images.length < 3} className="w-full justify-center sm:w-auto">
            Submit Trade-In Request
          </SlantButton>
          <SlantButton as={Link} to="/account/trade-ins" variant="outline" arrow={false} className="w-full justify-center sm:w-auto">Cancel</SlantButton>
        </div>
      </form>
    </div>
  );
}
