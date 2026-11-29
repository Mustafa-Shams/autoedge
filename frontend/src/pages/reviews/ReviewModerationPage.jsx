/**
 * ReviewModerationPage — staff page for managers to view and moderate customer reviews.
 * Spec 7.6, 10.4 — manager can toggle is_visible on reviews.
 * Decision #24: Clicking a row opens a detail modal with full review text.
 * Phase 9c: same filters, paging and Hide/Show (no confirmation, as before); kit table, star ratings with words,
 * kit detail dialog, shared dates.
 */
import { useState, useEffect, useCallback } from 'react';
import { getReviews, setReviewVisibility } from '../../api/reviewsApi';
import { apiError } from '../../utils/apiError';
import { Eye, EyeOff, RefreshCw } from 'lucide-react';
import { Alert, Button, DataTable, Modal, Pagination, SlantButton, rangeText } from '../../ui/kit';
import { formatDate } from '../../utils/formatters';
import { emptyText, loadErrorText } from '../../utils/listText';
import PageHeader from '../../components/common/PageHeader';
import FilterBar, { FilterSelect } from '../../components/common/FilterBar';
import StatusBadge from '../../components/common/StatusBadge';
import StarRating from '../../components/common/StarRating';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import DetailList from '../../components/common/DetailList';

export default function ReviewModerationPage() {
  const [reviews, setReviews] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [visibilityFilter, setVisibilityFilter] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  const [selectedReview, setSelectedReview] = useState(null);

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = { page, page_size: pageSize };
      if (visibilityFilter !== '') params.is_visible = visibilityFilter === 'true';
      if (ratingFilter !== '') params.rating = parseInt(ratingFilter);
      const res = await getReviews(params);
      setReviews(res.data.items || []);
      setTotal(res.data.total || 0);
    } catch {
      setError(loadErrorText('reviews'));
    } finally {
      setLoading(false);
    }
  }, [page, visibilityFilter, ratingFilter]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleToggleVisibility = async (reviewId, currentVisible) => {
    try {
      setTogglingId(reviewId);
      setActionError(null);
      await setReviewVisibility(reviewId, { is_visible: !currentVisible });
      await fetchReviews();
      if (selectedReview?.review_id === reviewId) {
        setSelectedReview((prev) => ({ ...prev, is_visible: !currentVisible }));
      }
    } catch (err) {
      setActionError(apiError(err, 'Could not update review visibility.'));
    } finally {
      setTogglingId(null);
    }
  };

  const totalPages = Math.ceil(total / pageSize);
  const vehicle = (r) => r.vehicle_label || `Vehicle #${r.vehicle_id}`;
  const toggleButton = (r, size = 'sm') => (
    <Button size={size} variant="outline" loading={togglingId === r.review_id}
      className={r.is_visible ? '!border-danger !text-danger hover:!bg-danger hover:!text-white whitespace-nowrap' : 'whitespace-nowrap'}
      onClick={() => handleToggleVisibility(r.review_id, r.is_visible)}
      aria-label={`${r.is_visible ? 'Hide' : 'Show'} the review of ${vehicle(r)} by ${r.customer_name || 'Unknown'}`}
      icon={r.is_visible ? <EyeOff aria-hidden="true" className="h-4 w-4" /> : <Eye aria-hidden="true" className="h-4 w-4" />}>
      {r.is_visible ? 'Hide' : 'Show'}
    </Button>
  );

  const columns = [
    { key: 'review', label: 'Review', primary: true, render: (r) => (
      <span className="block min-w-0 max-w-[16rem]">
        <span className="block truncate font-semibold text-ink" title={r.title || undefined}>{r.title || 'Untitled review'}</span>
        <span className="block truncate text-xs text-ink-muted" title={r.body || undefined}>{r.body || '—'}</span>
      </span>
    ) },
    { key: 'vehicle', label: 'Vehicle', render: (r) => vehicle(r) },
    { key: 'customer', label: 'Customer', hideNarrow: true, render: (r) => (
      <span className="block min-w-0">
        <span className="block text-ink">{r.customer_name || 'Unknown'}</span>
        <span className="block max-w-[11rem] truncate text-xs text-ink-muted" title={r.customer_email || undefined}>{r.customer_email || '—'}</span>
      </span>
    ) },
    { key: 'rating', label: 'Rating', nowrap: true, render: (r) => <StarRating rating={r.rating} /> },
    { key: 'created_at', label: 'Date', nowrap: true, hideNarrow: true, render: (r) => <span className="ae-tabular">{formatDate(r.created_at)}</span> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.is_visible ? 'Visible' : 'Hidden'} /> },
    { key: 'action', label: 'Action', render: (r) => (
      <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>{toggleButton(r)}</span>
    ) },
  ];

  const s = selectedReview;
  return (
    <div>
      <PageHeader eyebrow="Inventory" title="Review moderation" description="Manage customer reviews — hide inappropriate content"
        actions={<Button variant="outline" size="sm" onClick={fetchReviews} disabled={loading} icon={<RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}>Refresh</Button>} />

      <FilterBar>
        <FilterSelect id="review-visibility" label="Filter by visibility" value={visibilityFilter} onChange={(e) => { setVisibilityFilter(e.target.value); setPage(1); }}>
          <option value="">All visibility</option>
          <option value="true">Visible</option>
          <option value="false">Hidden</option>
        </FilterSelect>
        <FilterSelect id="review-rating" label="Filter by rating" value={ratingFilter} onChange={(e) => { setRatingFilter(e.target.value); setPage(1); }}>
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((r) => <option key={r} value={String(r)}>{r} star{r !== 1 ? 's' : ''}</option>)}
        </FilterSelect>
        {!loading && !error && <span className="ae-tabular ml-auto text-sm text-ink-muted">{total} review{total !== 1 ? 's' : ''}</span>}
      </FilterBar>

      {actionError && <Alert tone="error" className="mb-4" onDismiss={() => setActionError(null)}>{actionError}</Alert>}

      {loading ? <LoadingSpinner message="Loading reviews…" rows={6} />
        : error ? <ErrorState message={error} onRetry={fetchReviews} />
          : reviews.length === 0 ? <EmptyState {...emptyText('reviews', { filter: Boolean(visibilityFilter || ratingFilter), firstTime: { title: 'No reviews yet', message: 'Customer reviews appear here.' } })} />
            : (
              <DataTable caption="Reviews" columns={columns} rows={reviews} rowKey={(r) => r.review_id} minTableWidth={760}
                onRowClick={(r) => setSelectedReview(r)} rowLabel={(r) => `View the review of ${vehicle(r)} by ${r.customer_name || 'Unknown'}`}
                footer={totalPages > 1 && (
                  <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                    <span className="ae-tabular text-sm text-ink-muted">{rangeText(page, pageSize, total, 'reviews')}</span>
                    <Pagination page={page} pages={totalPages} onChange={setPage} />
                  </div>
                )} />
            )}

      <Modal open={Boolean(s)} onClose={() => setSelectedReview(null)} size="md" eyebrow="Review" title={s?.title || 'Review detail'}
        footer={s && (
          <>
            <SlantButton variant="outline" arrow={false} onClick={() => setSelectedReview(null)}>Close</SlantButton>
            {s.is_visible
              ? <SlantButton loading={togglingId === s.review_id} loadingLabel="Hiding…" onClick={() => handleToggleVisibility(s.review_id, s.is_visible)}>Hide this review</SlantButton>
              : <SlantButton variant="outline" arrow={false} loading={togglingId === s.review_id} loadingLabel="Showing…" onClick={() => handleToggleVisibility(s.review_id, s.is_visible)}>Show this review</SlantButton>}
          </>
        )}>
        {s && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <StarRating rating={s.rating} size="h-5 w-5" showText />
              <StatusBadge status={s.is_visible ? 'Visible' : 'Hidden'} />
            </div>
            <p className="whitespace-pre-wrap rounded-ae-sm border border-line bg-ink/[0.02] p-4 text-sm leading-relaxed text-ink">{s.body}</p>
            <DetailList className="!grid-cols-1" items={[
              { label: 'Vehicle', value: vehicle(s) },
              { label: 'Customer', value: s.customer_name || 'Unknown' },
              { label: 'Email', value: s.customer_email },
              { label: 'Posted', value: formatDate(s.created_at), tabular: true },
            ]} />
            {actionError && <Alert tone="error">{actionError}</Alert>}
          </div>
        )}
      </Modal>
    </div>
  );
}
