/**
 * ReviewForm — inline review form on CarDetailPage.
 * Spec 7.6: logged-in only; one per (vehicle, customer); rating 1-5; body min 10 chars.
 * If user has already reviewed, shows their existing review with edit/delete options.
 * Phase 6: kit fields (accessible star input), errors on their fields (icon + text), success notice, and a
 * confirmation before deleting. Same API calls, rules and messages.
 */
import { useState, useEffect, useRef } from 'react';
import { createReview, updateReview, deleteReview, getMyReviews } from '../../api/storeApi';
import ConfirmDialog from '../common/ConfirmDialog';
import { Alert, Badge, Icons, Input, SlantButton, Spinner, StarRatingInput, Textarea, cx, ratingText } from '../../ui/kit';

function Stars({ value }) {
  return (
    <span className="flex items-center gap-2">
      <span className="flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <Icons.Star key={n} className={cx('h-4 w-4', n <= value ? 'fill-current text-warning' : 'text-ink-muted')} />
        ))}
      </span>
      <span className="text-sm text-ink">{ratingText(value)}</span>
    </span>
  );
}

export default function ReviewForm({ vehicleId, onReviewSubmitted }) {
  const [myReview, setMyReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [errorField, setErrorField] = useState(null); // 'rating' | 'body' | null (server error)
  const [success, setSuccess] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // One timer for the success notice: a newer message must not be cleared by an older message's timer.
  const successTimer = useRef(null);
  const flash = (text) => {
    clearTimeout(successTimer.current);
    setSuccess(text);
    successTimer.current = setTimeout(() => setSuccess(null), 4000);
  };
  useEffect(() => () => clearTimeout(successTimer.current), []);

  // Form fields
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  // Check if user already reviewed this vehicle
  useEffect(() => {
    const checkExisting = async () => {
      try {
        setLoading(true);
        const res = await getMyReviews();
        const existing = (res.data || []).find((r) => r.vehicle_id === parseInt(vehicleId));
        if (existing) {
          setMyReview(existing);
          setRating(existing.rating);
          setTitle(existing.title || '');
          setBody(existing.body || '');
        }
      } catch {
        // Silently fail — user might not be authenticated yet
      } finally {
        setLoading(false);
      }
    };
    checkExisting();
  }, [vehicleId]);

  const resetForm = () => {
    setRating(0);
    setTitle('');
    setBody('');
    setError(null);
    setErrorField(null);
    setEditing(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setErrorField(null);
    setSuccess(null);

    if (rating < 1 || rating > 5) {
      setError('Please select a rating (1-5 stars).');
      setErrorField('rating');
      return;
    }
    if (body.trim().length < 10) {
      setError('Review must be at least 10 characters.');
      setErrorField('body');
      setTimeout(() => document.getElementById('review-body')?.focus(), 0);
      return;
    }

    try {
      setSubmitting(true);
      if (myReview && editing) {
        // Update
        const res = await updateReview(myReview.review_id, { rating, title: title || null, body });
        setMyReview(res.data);
        setEditing(false);
        flash('Review updated successfully!');
      } else {
        // Create
        const res = await createReview({ vehicle_id: parseInt(vehicleId), rating, title: title || null, body });
        setMyReview(res.data);
        flash('Review submitted successfully!');
      }
      onReviewSubmitted?.();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (err.response?.status === 409) {
        setError('You have already reviewed this vehicle.');
      } else if (typeof detail === 'string') {
        setError(detail);
      } else if (Array.isArray(detail)) {
        setError(detail.map((d) => d.msg).join('; '));
      } else {
        setError('Failed to submit review. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!myReview) return;
    try {
      setDeleting(true);
      await deleteReview(myReview.review_id);
      setMyReview(null);
      resetForm();
      flash('Review deleted.');
      onReviewSubmitted?.();
    } catch {
      setError('Failed to delete review.');
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (loading) {
    return <p className="flex items-center gap-2 py-4 text-sm text-ink-muted" role="status"><Spinner /> Loading your review…</p>;
  }

  const notice = (
    <>
      {success && <Alert tone="success" className="mt-4">{success}</Alert>}
      {error && !errorField && <Alert tone="error" className="mt-4">{error}</Alert>}
    </>
  );

  // If already reviewed and not editing — show existing review summary
  if (myReview && !editing) {
    return (
      <div className="rounded-ae border border-line p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="ae-label text-ink">Your review</h3>
          {!myReview.is_visible && <Badge tone="warning">Hidden by moderator</Badge>}
        </div>
        <div className="mt-3"><Stars value={myReview.rating} /></div>
        {myReview.title && <p className="mt-3 text-sm font-semibold text-ink">{myReview.title}</p>}
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">{myReview.body}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <SlantButton variant="outline" arrow={false} onClick={() => { setEditing(true); setSuccess(null); }}>Edit</SlantButton>
          <SlantButton variant="ghost" arrow={false} onClick={() => setConfirmDelete(true)} disabled={deleting}>
            <Icons.Close className="h-4 w-4" />Delete
          </SlantButton>
        </div>
        {notice}
        <ConfirmDialog isOpen={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={handleDelete}
          title="Delete your review?" message="Your rating and review for this car will be removed. You can write a new one later."
          confirmLabel="Delete review" cancelLabel="Keep review" variant="danger" isLoading={deleting} />
      </div>
    );
  }

  // Review form (new or editing)
  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-ae border border-line p-5">
      <h3 className="ae-label mb-4 text-ink">{editing ? 'Edit your review' : 'Write a review'}</h3>
      <div className="space-y-5">
        <StarRatingInput label="Rating" required value={rating}
          onChange={(n) => { setRating(n); if (errorField === 'rating') { setError(null); setErrorField(null); } }}
          error={errorField === 'rating' ? error : undefined} />
        <Input id="review-title" label="Title" optional value={title} maxLength={120}
          onChange={(e) => setTitle(e.target.value)} placeholder="Sum up your experience" />
        <Textarea id="review-body" label="Review" required rows={4} value={body}
          onChange={(e) => { setBody(e.target.value); if (errorField === 'body') { setError(null); setErrorField(null); } }}
          placeholder="Share your experience with this vehicle…" error={errorField === 'body' ? error : undefined}
          hint={`${body.trim().length}/10 characters minimum`} />
      </div>
      {notice}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <SlantButton type="submit" loading={submitting} loadingLabel={editing ? 'Updating…' : 'Submitting…'}>
          {editing ? 'Update Review' : 'Submit Review'}
        </SlantButton>
        {editing && (
          <SlantButton variant="outline" arrow={false} onClick={() => {
            setEditing(false);
            setRating(myReview.rating);
            setTitle(myReview.title || '');
            setBody(myReview.body || '');
            setError(null);
            setErrorField(null);
          }}>
            Cancel
          </SlantButton>
        )}
      </div>
    </form>
  );
}
