/**
 * NewEnquiryModal — create a new enquiry thread per spec 7.5.
 * Supports optional pre-filled vehicle_id and subject (for "Ask about finance" etc).
 * Phase 6: kit Modal and fields. Same fields, validation order and messages, payload and API call.
 * The first validation problem is shown on its field (icon + text) and focus moves there.
 */
import { useState, useEffect, useRef } from 'react';
import { createEnquiry } from '../../api/storeApi';
import { ENQUIRY_CATEGORIES } from './CategoryBadge';
import { Alert, Input, Modal, Select, SlantButton, Textarea } from '../../ui/kit';

export default function NewEnquiryModal({
  isOpen, onClose, onCreated, vehicleId = null, prefillSubject = '', defaultCategory = null,
}) {
  const initialCategory = defaultCategory || (vehicleId ? 'Vehicle/Price' : '');
  const [category, setCategory] = useState(initialCategory);
  const [subject, setSubject] = useState(prefillSubject);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const sendingRef = useRef(false);
  const [error, setError] = useState(null);
  const [errorField, setErrorField] = useState(null); // 'category' | 'subject' | 'message' | null (server error)
  const subjectRef = useRef(null);

  // Reset form when opening
  useEffect(() => {
    if (isOpen) {
      setSubject(prefillSubject);
      setCategory(initialCategory);
      setMessage('');
      setError(null);
      setErrorField(null);
      sendingRef.current = false;
      setSubmitting(false);
      setTimeout(() => subjectRef.current?.focus(), 100);
    }
  }, [isOpen, prefillSubject, initialCategory]);

  const fail = (field, text) => {
    setError(text);
    setErrorField(field);
    setTimeout(() => document.getElementById(`enq-${field}`)?.focus(), 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return; // a second click before React re-renders must not send again
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (!category) {
      fail('category', 'Choose what your enquiry is about.');
      return;
    }
    if (trimmedSubject.length < 3) {
      fail('subject', 'Subject must be at least 3 characters.');
      return;
    }
    if (trimmedMessage.length < 5) {
      fail('message', 'Message must be at least 5 characters.');
      return;
    }

    try {
      sendingRef.current = true;
      setSubmitting(true);
      setError(null);
      setErrorField(null);
      const payload = {
        category,
        subject: trimmedSubject,
        message: trimmedMessage,
      };
      if (vehicleId) payload.vehicle_id = vehicleId;
      await createEnquiry(payload);
      onCreated?.();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        setError(detail);
      } else if (Array.isArray(detail)) {
        setError(detail.map((d) => d.msg || d).join(', '));
      } else {
        setError('Failed to create enquiry. Please try again.');
      }
    } finally {
      sendingRef.current = false;
      setSubmitting(false);
    }
  };

  const fieldError = (field) => (errorField === field ? error : undefined);
  const dirty = message.trim().length > 0 || subject !== prefillSubject;

  return (
    <Modal open={isOpen} onClose={onClose} title="New Enquiry" eyebrow={category === 'Finance' ? 'Finance enquiry' : 'Enquiry'}
      size="md" onSubmit={handleSubmit} dismissible={!submitting && !dirty}
      footer={(
        <>
          <SlantButton variant="outline" arrow={false} onClick={onClose} disabled={submitting}>Cancel</SlantButton>
          <SlantButton type="submit" loading={submitting} loadingLabel="Sending…">Send Enquiry</SlantButton>
        </>
      )}>
      <div className="space-y-6">
        {/* Category decides which team answers */}
        <Select id="enq-category" label="What is it about?" value={category} required
          onChange={(e) => { setCategory(e.target.value); if (errorField === 'category') setError(null); }}
          error={fieldError('category')}
          hint={ENQUIRY_CATEGORIES.find((c) => c.value === category)?.team || 'We route your question to the right team.'}>
          <option value="" disabled>Choose a topic…</option>
          {ENQUIRY_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </Select>

        <Input ref={subjectRef} id="enq-subject" label="Subject" value={subject} maxLength={150}
          onChange={(e) => { setSubject(e.target.value); if (errorField === 'subject') setError(null); }}
          placeholder="e.g. Question about the 2024 BMW X5" error={fieldError('subject')}
          hint={`${subject.trim().length}/150 characters`} />

        <Textarea id="enq-message" label="Message" value={message} rows={5}
          onChange={(e) => { setMessage(e.target.value); if (errorField === 'message') setError(null); }}
          placeholder="Type your question or enquiry here..." error={fieldError('message')} />

        {error && !errorField && <Alert tone="error">{error}</Alert>}
      </div>
    </Modal>
  );
}
