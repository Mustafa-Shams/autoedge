/**
 * TestDriveModal — slot picker for booking test drives from CarDetailPage.
 * Per spec 7.3 and 11.4: date picker (today+2h to +30 days, Mon–Sat),
 * hourly slots 09:00–17:00, shows available/taken, notes field.
 * Phase 6: kit Modal and fields; same dates, slots, API call, messages and success view.
 */
import { localDateStr, validTestDriveDates } from './testDriveDates';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTestDriveSlots } from '../../api/publicApi';
import * as storeApi from '../../api/storeApi';
import { Alert, cx, Modal, SlantButton, Spinner, Textarea } from '../../ui/kit';

// Phase 10: dates from tomorrow (Mon–Sat, 30 days) as local calendar days (testDriveDates.js, Vitest).
const getValidDates = () => validTestDriveDates();
const formatDateStr = localDateStr;

const CHOICE = 'inline-flex min-h-[44px] items-center justify-center rounded-ae-sm border text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

export default function TestDriveModal({ isOpen, onClose, vehicle }) {
  const navigate = useNavigate();

  const [validDates] = useState(getValidDates);
  const [selectedDate, setSelectedDate] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [picked, setPicked] = useState(false); // the customer chose a date; stop moving to the next free day

  // Reset when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedDate(validDates.length > 0 ? validDates[0] : null);
      setPicked(false);
      setSelectedTime(null);
      setSlots([]);
      setNotes('');
      setError('');
      setSuccess(false);
      setSubmitting(false);
    }
  }, [isOpen, validDates]);

  // Fetch slots when date changes
  useEffect(() => {
    if (!isOpen || !selectedDate || !vehicle) return;

    const fetchSlots = async () => {
      setLoadingSlots(true);
      setSelectedTime(null);
      try {
        const res = await getTestDriveSlots(vehicle.vehicle_id, formatDateStr(selectedDate));
        const list = res.data.slots || [];
        // Open on the first day with a free slot: until the customer picks a day, move on from a full one.
        const next = validDates[validDates.findIndex((d) => formatDateStr(d) === formatDateStr(selectedDate)) + 1];
        if (!picked && !list.some((slot) => slot.available) && next) { setSelectedDate(next); return; }
        setSlots(list);
      } catch {
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    };
    fetchSlots();
  }, [isOpen, selectedDate, vehicle, picked, validDates]);

  if (!vehicle) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDate || !selectedTime || submitting) return;

    setSubmitting(true);
    setError('');

    try {
      await storeApi.requestTestDrive({
        vehicle_id: vehicle.vehicle_id,
        scheduled_date: formatDateStr(selectedDate),
        scheduled_time: selectedTime,
        notes: notes.trim() || null,
      });
      setSuccess(true);
    } catch (err) {
      const detail = err.response?.data?.detail || 'Failed to request test drive.';
      setError(detail);
    } finally {
      setSubmitting(false);
    }
  };

  const vehicleName = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;

  if (success) {
    return (
      <Modal open={isOpen} onClose={onClose} title="Test Drive Requested!" eyebrow="Test drive" size="md" dismissible={false}
        footer={(
          <>
            <SlantButton variant="outline" arrow={false} onClick={onClose}>Close</SlantButton>
            <SlantButton onClick={() => { navigate('/account/test-drives'); onClose(); }}>View My Test Drives</SlantButton>
          </>
        )}>
        <div className="space-y-5">
          <Alert tone="success">Your test drive request has been submitted. We&apos;ll confirm shortly (within 48 hours).</Alert>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-ae-sm border border-line p-4">
            <div><dt className="ae-label text-ink-muted">Vehicle</dt><dd className="mt-0.5 font-medium text-ink">{vehicleName}</dd></div>
            <div><dt className="ae-label text-ink-muted">Date</dt>
              <dd className="mt-0.5 font-medium text-ink">{selectedDate ? selectedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</dd></div>
            <div><dt className="ae-label text-ink-muted">Time</dt><dd className="ae-tabular mt-0.5 font-medium text-ink">{selectedTime || '—'}</dd></div>
            <div><dt className="ae-label text-ink-muted">Status</dt><dd className="mt-0.5 font-medium text-warning">Awaiting Confirmation</dd></div>
          </dl>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open={isOpen} onClose={onClose} title="Book a Test Drive" eyebrow="Test drive" description={vehicleName} size="md"
      onSubmit={handleSubmit} dismissible={!submitting && !notes.trim() && !selectedTime}
      footer={(
        <>
          <SlantButton variant="outline" arrow={false} onClick={onClose}>Cancel</SlantButton>
          <SlantButton type="submit" loading={submitting} loadingLabel="Requesting…" disabled={submitting || !selectedDate || !selectedTime}>
            Request Test Drive
          </SlantButton>
        </>
      )}>
      <div className="space-y-6">
        {/* Date picker — horizontal scroll (min-w-0: a fieldset must not widen the modal body) */}
        <fieldset className="min-w-0">
          <legend className="ae-label mb-2 text-ink-muted">Select date</legend>
          <div className="ae-no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1">
            {validDates.slice(0, 14).map((d) => {
              const isSelected = selectedDate && formatDateStr(d) === formatDateStr(selectedDate);
              return (
                <button key={formatDateStr(d)} type="button" onClick={() => { setPicked(true); setSelectedDate(d); }} aria-pressed={Boolean(isSelected)}
                  className={cx(CHOICE, 'shrink-0 flex-col px-3 py-2',
                    isSelected ? 'border-2 border-ink bg-ink text-white' : 'border-ink-muted/50 text-ink hover:border-ink')}>
                  <span className="font-semibold">{d.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                  <span className="text-xs">{d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Time slots */}
        <fieldset className="min-w-0">
          <legend className="ae-label mb-2 text-ink-muted">Select time slot</legend>
          {loadingSlots ? (
            <p className="flex items-center gap-2 py-4 text-sm text-ink-muted" role="status"><Spinner /> Loading available slots…</p>
          ) : slots.length === 0 ? (
            <p className="py-4 text-sm text-ink-muted">No slots available for this date. Try another date.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((slot) => {
                const isSelected = selectedTime === slot.time;
                const isAvailable = slot.available;
                return (
                  <button key={slot.time} type="button" disabled={!isAvailable} aria-pressed={isSelected}
                    onClick={() => {
                      if (isAvailable) {
                        setSelectedTime(slot.time);
                        setError('');
                      }
                    }}
                    className={cx(CHOICE, 'ae-tabular px-2',
                      isSelected ? 'border-2 border-ink bg-ink font-semibold text-white'
                        : isAvailable ? 'border-ink-muted/50 text-ink hover:border-ink'
                          : 'cursor-not-allowed border-line bg-ink/5 text-ink-muted line-through')}>
                    {slot.time}{!isAvailable && <span className="sr-only"> (taken)</span>}
                  </button>
                );
              })}
            </div>
          )}
        </fieldset>

        {/* Notes */}
        <Textarea id="td-notes" label="Notes" optional value={notes} onChange={(e) => setNotes(e.target.value)}
          placeholder="Any special requests or preferences…" rows={2} />

        {error && <Alert tone="error">{error}</Alert>}
      </div>
    </Modal>
  );
}
