/**
 * NewServiceBookingPage — multi-step service booking form per spec 7.8.
 *
 * Steps:
 * 1. Select vehicle from garage
 * 2. Select service type
 * 3. Select technician (or "No Preference") — filtered by required_specialty
 * 4. Select date (Mon–Sat, tomorrow → +30 days) and time slot (09:00–16:00)
 * 5. Payment confirmation (password + idempotency key)
 */
import { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate, useSearchParams, Link } from 'react-router-dom';
import * as storeApi from '../../api/storeApi';
import * as publicApi from '../../api/publicApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import BankCard from '../../components/payment/BankCard';
import PinHint from '../../components/payment/PinHint';
import ProcessingSteps from '../../components/payment/ProcessingSteps';
import BackButton from '../../components/common/BackButton';
import { formatPrice } from '../../utils/formatters';
import { formatAccountDate, formatAccountDay, formatAccountTime } from '../../utils/accountDates';
import EmptyState from '../../components/common/EmptyState';
import PersonPhoto from '../../components/common/PersonPhoto';
import { localDateStr, validTestDriveDates } from '../../components/cars/testDriveDates';
import { Alert, CarImage, Icons, PasswordInput, SlantButton, Textarea, cx } from '../../ui/kit';

function generateIdempotencyKey() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Dates: tomorrow to +30 days, Mon–Sat only. Phase 10: sent as the LOCAL calendar day; toISOString() sent the
// previous day between local midnight and 5 AM (UTC+5), which the backend rejected ("at least tomorrow").
function getAvailableDates() {
  return validTestDriveDates(new Date(), 30).map((d) => ({
    date: localDateStr(d),
    label: formatAccountDay(d, { weekday: 'short', month: 'short', day: 'numeric' }),
    dayOfWeek: formatAccountDay(d, { weekday: 'long' }),
  }));
}

const TIME_SLOTS = Array.from({ length: 8 }, (_, i) => {
  const hour = 9 + i;
  return { value: `${hour.toString().padStart(2, '0')}:00`, label: `${hour > 12 ? hour - 12 : hour}:00 ${hour >= 12 ? 'PM' : 'AM'}` };
});

const STEP_NAMES = ['Vehicle', 'Service', 'Technician', 'Date and time', 'Payment'];
const CHOICE = 'inline-flex min-h-[44px] items-center justify-center rounded-ae-sm border text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const OPTION = 'flex w-full items-center gap-4 rounded-ae border border-line p-4 text-left transition-colors hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

function StepBack({ onClick }) {
  return <SlantButton variant="outline" arrow={false} onClick={onClick}><Icons.ChevronLeft className="h-4 w-4" />Back</SlantButton>;
}

export default function NewServiceBookingPage() {
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();
  const location = useLocation();
  const requestedCar = Number(searchParams.get('car'));
  // "Book this service" on the Service page links here with ?service=<id>: that service is chosen for the customer.
  const requestedService = Number(searchParams.get('service'));
  const [serviceFromLink, setServiceFromLink] = useState(false);

  // Data
  const [garageCars, setGarageCars] = useState([]);
  const [serviceTypes, setServiceTypes] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [bankSummary, setBankSummary] = useState(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingTechs, setLoadingTechs] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [loadingBank, setLoadingBank] = useState(false);

  // Form state
  const [step, setStep] = useState(1); // 1: car, 2: service type, 3: technician, 4: date/time, 5: payment
  const [selectedCar, setSelectedCar] = useState(null);
  const [selectedServiceType, setSelectedServiceType] = useState(null);
  const [selectedTechId, setSelectedTechId] = useState(null); // null = "No Preference"
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [phase, setPhase] = useState('form'); // 'form' | 'processing' | 'success'
  const [submitting, setSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);

  const availableDates = useMemo(() => getAvailableDates(), []);
  const idempotencyKey = useMemo(() => generateIdempotencyKey(), []);

  // Load initial data
  useEffect(() => {
    const loadAll = async () => {
      try {
        const [carsRes, typesRes] = await Promise.all([
          storeApi.getGarage(),
          publicApi.getServiceTypes(),
        ]);
        const availableCars = carsRes.data.filter(car => !car.traded_in);
        setGarageCars(availableCars);
        const types = typesRes.data.filter(t => t.is_active !== false);
        setServiceTypes(types);
        const service = types.find(t => t.service_type_id === requestedService);
        if (service) {
          setSelectedServiceType(service);
          setServiceFromLink(true);
        }
        const requested = availableCars.find(car => car.cv_id === requestedCar);
        if (requested) {
          setSelectedCar(requested);
          setStep(service ? 3 : 2);
        }
      } catch {
        setError('Failed to load data. Please try again.');
      } finally {
        setLoadingInit(false);
      }
    };
    loadAll();
  }, [requestedCar, requestedService]);

  // Load technicians when service type is selected (filter by specialty)
  useEffect(() => {
    if (!selectedServiceType) return;
    setLoadingTechs(true);
    const specialty = selectedServiceType.required_specialty || undefined;
    publicApi.getTechnicians(specialty)
      .then((res) => setTechnicians(res.data))
      .catch(() => setTechnicians([]))
      .finally(() => setLoadingTechs(false));
  }, [selectedServiceType]);

  // Load slot availability when technician + date is selected
  useEffect(() => {
    if (!selectedDate) { setAvailability(null); return; }
    if (selectedTechId === null) {
      // No preference — show all slots as available
      setAvailability(TIME_SLOTS.map(s => ({ time: s.value, available: true })));
      return;
    }
    setLoadingSlots(true);
    publicApi.getTechnicianAvailability(selectedTechId, selectedDate)
      .then((res) => setAvailability(res.data.slots))
      .catch(() => setAvailability(TIME_SLOTS.map(s => ({ time: s.value, available: true }))))
      .finally(() => setLoadingSlots(false));
  }, [selectedTechId, selectedDate]);

  // Load bank when reaching payment step
  useEffect(() => {
    if (step !== 5) return;
    setLoadingBank(true);
    storeApi.getBankSummary()
      .then((res) => setBankSummary(res.data))
      .catch(() => setBankSummary(null))
      .finally(() => setLoadingBank(false));
  }, [step]);

  const bookingFee = selectedServiceType
    ? parseFloat(selectedServiceType.booking_fee)
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || phase !== 'form') return;
    if (!password.trim()) {
      setError('Please enter your password to confirm payment.');
      return;
    }

    setError('');
    setSubmitting(true);
    setPhase('processing');

    try {
      const res = await storeApi.createServiceBooking({
        cv_id: selectedCar.cv_id,
        service_type_id: selectedServiceType.service_type_id,
        technician_id: selectedTechId || null,
        booking_date: selectedDate,
        time_slot: selectedSlot,
        notes: notes.trim() || null,
        password: password.trim(),
        idempotency_key: idempotencyKey,
      });
      setBookingResult(res.data);
    } catch (err) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail || '';

      if (status === 401) setError('Incorrect password. Please try again.');
      else if (status === 402) setError(detail || 'Payment declined — insufficient funds.');
      else if (status === 409) setError(detail || 'Time slot is no longer available.');
      else if (status === 422) setError(detail || 'Invalid request. Please check your inputs.');
      else setError(detail || 'Something went wrong. Please try again.');

      setPhase('form');
      setSubmitting(false);
    }
  };

  const handleProcessingComplete = () => {
    setPhase('success');
  };

  const selectedTech = technicians.find(t => t.user_id === selectedTechId);

  if (loadingInit) return <LoadingSpinner text="Loading…" />;

  // ── No cars in garage ─────────────────────────────────────────────
  if (error && !garageCars.length) {
    return (
      <Alert tone="error" actions={<button type="button" className="ae-link font-semibold" onClick={() => window.location.reload()}>Retry</button>}>{error}</Alert>
    );
  }
  if (garageCars.length === 0) {
    const back = encodeURIComponent(`${location.pathname}${location.search}`);
    return (
      <EmptyState title="No car to service yet"
        description="You don't have a car in your garage yet that can be serviced for this service."
        actionLabel="Add a car" actionTo={`/account/garage?add=1&return=${back}`} />
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <BackButton fallback="/account/service-bookings" label="Back to Service Bookings" className="mb-4" />

      <p className="ae-label text-ink-muted">Service</p>
      <h1 className="mt-2">Book a Service</h1>
      <p className="mt-2 mb-6 text-sm text-ink-muted">
        Follow the steps below to schedule a service appointment.
      </p>

      {/* Stepper: 5 steps, current one named (text, not colour alone) */}
      {phase === 'form' && (
        <nav aria-label="Booking steps" className="mb-8">
          <p className="ae-label mb-2 text-ink">Step {step} of 5 · {STEP_NAMES[step - 1]}</p>
          <ol className="grid grid-cols-5 gap-1.5">
            {STEP_NAMES.map((name, i) => (
              <li key={name} aria-current={i + 1 === step ? 'step' : undefined}>
                <span aria-hidden="true" className={`block h-1.5 rounded-full transition-colors ${i + 1 <= step ? 'bg-accent' : 'bg-line'}`} />
                <span className={`mt-1.5 hidden text-xs sm:block ${i + 1 === step ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
                  {i + 1 < step && <span className="sr-only">Done: </span>}{name}
                </span>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {/* ── STEP 1: Select Vehicle ──────────────────────────────── */}
      {phase === 'form' && step === 1 && (
        <div>
          <h2 className="text-base font-semibold text-text-primary mb-1">
            1. Choose the car to service
          </h2>
          {serviceFromLink && selectedServiceType && (
            <p className="mb-3 text-sm text-ink-muted">Service: <span className="font-semibold text-ink">{selectedServiceType.name}</span>
              {' · '}<button type="button" className="ae-link font-semibold" onClick={() => setServiceFromLink(false)}>Choose another service</button></p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {garageCars.map((car) => (
              <button
                key={car.cv_id}
                type="button"
                aria-pressed={selectedCar?.cv_id === car.cv_id}
                onClick={() => { setSelectedCar(car); setStep(serviceFromLink && selectedServiceType ? 3 : 2); }}
                className={`flex w-full items-center gap-4 rounded-ae border p-3 text-left transition-colors ${
                  selectedCar?.cv_id === car.cv_id ? 'border-2 border-ink' : 'border-line hover:border-ink'}`}
              >
                <CarImage src={car.image_url || car.main_image_url} alt="" preset="thumb" sizes="112px" markHeight={28}
                  className="aspect-video w-24 shrink-0 rounded-ae-sm" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{car.year} {car.make} {car.model}</span>
                  <span className="block text-xs text-ink-muted">{[car.color, car.plate_number].filter(Boolean).join(' · ') || 'No details'}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── STEP 2: Select Service Type ─────────────────────────── */}
      {phase === 'form' && step === 2 && (
        <section aria-labelledby="step2-title" className="space-y-4">
          <StepBack onClick={() => setStep(1)} />
          <div>
            <h2 id="step2-title" className="ae-display text-2xl uppercase">2. Select service type</h2>
            <p className="mt-1 text-sm text-ink-muted">For: <span className="font-semibold text-ink">{selectedCar?.year} {selectedCar?.make} {selectedCar?.model}</span></p>
          </div>
          <div className="grid gap-3">
            {serviceTypes.map((st) => (
              <button key={st.service_type_id} type="button"
                onClick={() => { setSelectedServiceType(st); setSelectedTechId(null); setStep(3); }}
                className={OPTION}>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink">{st.name}</span>
                  {st.description && <span className="mt-0.5 block text-sm text-ink-muted line-clamp-2">{st.description}</span>}
                  <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                    {st.duration_minutes && <span className="inline-flex items-center gap-1"><Icons.Clock className="h-3.5 w-3.5" />~{st.duration_minutes} min</span>}
                    {st.required_specialty && <span>Requires: {st.required_specialty}</span>}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="ae-tabular block font-semibold text-ink">{formatPrice(st.booking_fee)}</span>
                  <span className="block text-xs text-ink-muted">booking fee</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ── STEP 3: Select Technician ───────────────────────────── */}
      {phase === 'form' && step === 3 && (
        <section aria-labelledby="step3-title" className="space-y-4">
          <StepBack onClick={() => setStep(serviceFromLink ? 1 : 2)} />
          <div>
            <h2 id="step3-title" className="ae-display text-2xl uppercase">3. Choose a technician</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {selectedServiceType?.name}
              {selectedServiceType?.required_specialty && ` — ${/specialist$/i.test(selectedServiceType.required_specialty.trim()) ? selectedServiceType.required_specialty : `${selectedServiceType.required_specialty} specialist`}`}
            </p>
          </div>
          {loadingTechs ? (
            <LoadingSpinner text="Loading technicians…" />
          ) : (
            <div className="grid gap-3">
              {/* No preference option */}
              <button type="button" onClick={() => { setSelectedTechId(null); setSelectedDate(''); setSelectedSlot(''); setStep(4); }} className={OPTION}>
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-accent"><Icons.Wrench className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink">No Preference</span>
                  <span className="block text-sm text-ink-muted">Staff will assign the best available technician</span>
                </span>
              </button>
              {technicians.map((tech) => (
                <button key={tech.user_id} type="button"
                  onClick={() => { setSelectedTechId(tech.user_id); setSelectedDate(''); setSelectedSlot(''); setStep(4); }}
                  className={OPTION}>
                  <PersonPhoto src={tech.photo_url} name={tech.full_name} className="h-11 w-11" initialClassName="text-lg" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{tech.full_name}</span>
                    <span className="block text-sm text-ink-muted">{tech.specialty}{tech.years_experience > 0 && ` · ${tech.years_experience} years exp.`}</span>
                    {tech.bio && <span className="mt-0.5 block text-xs text-ink-muted line-clamp-1">{tech.bio}</span>}
                  </span>
                </button>
              ))}
              {technicians.length === 0 && (
                <p className="py-4 text-center text-sm text-ink-muted">No technicians available for this specialty. Choose "No Preference".</p>
              )}
            </div>
          )}
        </section>
      )}

      {/* ── STEP 4: Select Date & Time ──────────────────────────── */}
      {phase === 'form' && step === 4 && (
        <section aria-labelledby="step4-title" className="space-y-6">
          <StepBack onClick={() => setStep(3)} />
          <div>
            <h2 id="step4-title" className="ae-display text-2xl uppercase">4. Pick date and time</h2>
            <p className="mt-1 text-sm text-ink-muted">{selectedServiceType?.name} · {selectedTech ? selectedTech.full_name : 'No Preference'}</p>
          </div>

          {/* Date chips (wrap; no nested scroll area) */}
          <fieldset className="min-w-0">
            <legend id="date-label" className="ae-label mb-2 text-ink-muted">Date</legend>
            <div role="group" aria-labelledby="date-label" className="flex flex-wrap gap-2">
              {availableDates.map((d) => {
                const on = selectedDate === d.date;
                return (
                  <button key={d.date} type="button" aria-pressed={on}
                    onClick={() => { setSelectedDate(d.date); setSelectedSlot(''); }}
                    className={cx(CHOICE, 'px-3', on ? 'border-2 border-ink bg-ink font-semibold text-white' : 'border-ink-muted/50 text-ink hover:border-ink')}>
                    {d.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Time slots */}
          {selectedDate && (
            <fieldset className="min-w-0">
              <legend id="timeslot-label" className="ae-label mb-2 text-ink-muted">Time slot</legend>
              {loadingSlots ? (
                <LoadingSpinner size="sm" text="Checking availability…" />
              ) : (
                <div role="group" aria-labelledby="timeslot-label" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {TIME_SLOTS.map((slot) => {
                    const slotData = availability?.find(a => a.time === slot.value);
                    const isAvailable = slotData ? slotData.available : true;
                    const on = selectedSlot === slot.value;
                    return (
                      <button key={slot.value} type="button" disabled={!isAvailable} aria-pressed={on}
                        onClick={() => setSelectedSlot(slot.value)}
                        className={cx(CHOICE, 'ae-tabular px-2', on ? 'border-2 border-ink bg-ink font-semibold text-white'
                          : isAvailable ? 'border-ink-muted/50 text-ink hover:border-ink' : 'cursor-not-allowed border-line bg-ink/5 text-ink-muted line-through')}>
                        {slot.label}{!isAvailable && <span className="sr-only"> (taken)</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </fieldset>
          )}

          {/* Notes */}
          <Textarea id="booking-notes" label="Notes" optional value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={3}
            placeholder="Describe any specific concerns or requests…" />

          {/* Continue button */}
          <SlantButton onClick={() => setStep(5)} disabled={!selectedDate || !selectedSlot}>Continue to Payment</SlantButton>
        </section>
      )}

      {/* ── STEP 5: Payment ─────────────────────────────────────── */}
      {phase === 'form' && step === 5 && (
        <form onSubmit={handleSubmit}>
          <StepBack onClick={() => setStep(4)} />
          <h2 className="ae-display mb-4 mt-4 text-2xl uppercase">5. Confirm and pay</h2>

          {/* Booking summary */}
          <dl className="mb-5 divide-y divide-line rounded-ae border border-line">
            {[['Vehicle', `${selectedCar?.year} ${selectedCar?.make} ${selectedCar?.model}`], ['Service', selectedServiceType?.name],
              ['Technician', selectedTech ? selectedTech.full_name : 'No Preference'], ['Date', formatAccountDate(selectedDate)], ['Time', formatAccountTime(selectedSlot)]].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 px-4 py-2.5 text-sm"><dt className="text-ink-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
            ))}
            {notes && <div className="px-4 py-2.5 text-sm text-ink-muted">{notes}</div>}
            <div className="flex items-baseline justify-between gap-4 bg-ink/[0.03] px-4 py-3">
              <dt className="font-semibold">Booking Fee</dt><dd className="ae-tabular text-lg font-semibold">{formatPrice(bookingFee)}</dd>
            </div>
          </dl>

          {/* Payment method */}
          <div className="mb-5">
            <label id="pay-from-label" className="block text-sm font-medium text-text-secondary mb-2">Pay from</label>
            {loadingBank ? (
              <div className="flex items-center gap-2 p-3 bg-bg-elevated rounded-ae">
                <div className="w-4 h-4 border-2 border-bg-border border-t-accent-blue rounded-full animate-spin" />
                <span className="text-sm text-text-muted">Loading bank account…</span>
              </div>
            ) : bankSummary ? (
              <div className="p-3 bg-bg-elevated rounded-ae">
                <BankCard
                  bankName="AutoEdge Demo Bank"
                  cardLast4={bankSummary.card_last4}
                  customerName={bankSummary.customer_name || 'Account Holder'}
                  balance={parseFloat(bankSummary.balance)}
                  compact
                />
                {parseFloat(bankSummary.balance) < bookingFee && (
                  <p className="mt-2 text-xs text-status-cancelled flex items-center gap-1">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                    </svg>
                    Insufficient funds — you need {formatPrice(bookingFee)} but have {formatPrice(bankSummary.balance)}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-status-cancelled p-3 bg-bg-elevated rounded-ae">
                Unable to load bank account. Please try again.
              </p>
            )}
          </div>

          {/* Password */}
          <div className="mb-5">
            <PasswordInput
              id="service-booking-password"
              name="password"
              label="Confirm with your account password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); if (error) setError(''); }}
              placeholder="Enter your password"
              error={error === 'Incorrect password. Please try again.' || error === 'Please enter your password to confirm payment.' ? error : undefined}
              required
              autoComplete="current-password"
            />
            <PinHint />
          </div>

          {/* Error */}
          {error && error !== 'Incorrect password. Please try again.' && error !== 'Please enter your password to confirm payment.' && (
            <Alert tone="error" className="mb-4"
              actions={error.toLowerCase().includes('insufficient funds') ? <Link to="/account/bank" className="ae-link font-semibold">Top up demo balance</Link> : undefined}>
              {error}
            </Alert>
          )}

          {/* Demo note (Article XVIII) */}
          <Alert tone="info" className="mb-5">Demo project — no real money is being charged. This is a simulated bank transaction.</Alert>

          {/* Submit */}
          <SlantButton type="submit" loading={submitting} loadingLabel="Processing…" disabled={submitting || loadingBank || !bankSummary} className="w-full sm:w-auto">
            Pay {formatPrice(bookingFee)}
          </SlantButton>
        </form>
      )}

      {/* ── PROCESSING PHASE ──────────────────────────────────────── */}
      {phase === 'processing' && (
        <section className="py-8 text-center" aria-live="polite">
          <h2 className="ae-display text-2xl uppercase">Processing payment</h2>
          <p className="mb-4 mt-2 text-sm text-ink-muted">Please wait while we process your booking…</p>
          <ProcessingSteps onComplete={handleProcessingComplete} />
        </section>
      )}

      {/* ── SUCCESS PHASE ─────────────────────────────────────────── */}
      {phase === 'success' && bookingResult && (
        <section aria-labelledby="booking-done" className="space-y-6 py-4">
          <Alert tone="success" title="Booking placed!">
            <span id="booking-done">Your service appointment has been scheduled.</span>
          </Alert>

          {/* Receipt summary */}
          <dl className="divide-y divide-line rounded-ae border border-line">
            {[
              ['Booking #', `SVC-${String(bookingResult.booking_id).padStart(6, '0')}`],
              bookingResult.reference_code && ['Transaction Ref', bookingResult.reference_code],
              ['Service', bookingResult.service_type_name],
              ['Date & Time', `${formatAccountDate(bookingResult.booking_date)} at ${formatAccountTime(bookingResult.time_slot)}`],
              ['Amount', formatPrice(bookingResult.fee_amount)],
              bookingResult.balance_after != null && ['New Balance', formatPrice(bookingResult.balance_after)],
            ].filter(Boolean).map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 px-4 py-2.5 text-sm"><dt className="text-ink-muted">{k}</dt><dd className="ae-tabular text-right font-medium">{v}</dd></div>
            ))}
          </dl>

          <Alert tone="info" title="What's next?">
            Our staff will review your booking and confirm it with an assigned technician. You'll receive a notification once confirmed.
          </Alert>
          <p className="text-xs text-ink-muted">Demo project — no real money was charged</p>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-4">
            <SlantButton as={Link} to="/account/service-bookings">My Bookings</SlantButton>
            <SlantButton as={Link} to={`/account/receipts/service/${bookingResult.booking_id}`} variant="outline" arrow={false}>View Receipt</SlantButton>
          </div>
        </section>
      )}
    </div>
  );
}
