/**
 * Staff EnquiriesPage — inbox list per spec 9 & 11.5.
 * Status filter, assign to me, pagination, customer + vehicle refs.
 * Only visible to managers and staff with handles_enquiries = true.
 * Phase 9b: same requests, filters and "Assign to me"; kit table (card list on narrow screens), status and
 * category badges, shared dates. A failed load shows only the error with Retry; a failed assignment shows an alert.
 */
import { useState, useEffect, useCallback } from 'react';
import { categoriesFor } from '../../utils/enquiryCategories';
import { useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { getEnquiries, updateEnquiry } from '../../api/enquiriesApi';
import { apiError } from '../../utils/apiError';
import { useAuth } from '../../hooks/useAuth';
import { formatDate } from '../../utils/formatters';
import { Alert, Badge, Button, DataTable, Pagination, rangeText } from '../../ui/kit';
import PageHeader from '../../components/common/PageHeader';
import FilterBar, { FilterSelect } from '../../components/common/FilterBar';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { emptyText, loadErrorText } from '../../utils/listText';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'Open', label: 'Open' },
  { value: 'Answered', label: 'Answered' },
  { value: 'Closed', label: 'Closed' },
];

const chip = (on) => `inline-flex min-h-[40px] items-center rounded-ae-sm border px-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
  on ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink hover:border-ink'}`;

export default function EnquiriesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [enquiries, setEnquiries] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [assignedFilter, setAssignedFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const pageSize = 20;

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = { page, page_size: pageSize };
      if (statusFilter) params.status_filter = statusFilter;
      if (categoryFilter) params.category = categoryFilter;
      if (assignedFilter === 'mine') params.assigned_to = user?.user_id;
      const res = await getEnquiries(params);
      if (!Array.isArray(res.data.items)) throw new Error("Invalid enquiry list response");
      setEnquiries(res.data.items);
      setTotal(res.data.total || 0);
    } catch {
      setError(loadErrorText("enquiries"));
      setEnquiries([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, assignedFilter, categoryFilter, user?.user_id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAssignToMe = async (enquiryId, e) => {
    e.stopPropagation();
    try {
      setActionError("");
      await updateEnquiry(enquiryId, { assigned_to: user?.user_id });
      fetchData();
    } catch (err) {
      setActionError(apiError(err, "Could not assign enquiry."));
    }
  };

  const totalPages = Math.ceil(total / pageSize);
  const filtered = statusFilter || assignedFilter || categoryFilter;

  const columns = [
    { key: 'subject', label: 'Enquiry', primary: true, render: (enq) => (
      <span className="block min-w-0">
        <span className="block break-words font-semibold text-ink">{enq.subject}</span>
        <span className="block text-xs text-ink-muted">{enq.customer?.full_name || `Customer #${enq.customer_id}`}</span>
      </span>
    ) },
    { key: 'category', label: 'Category', render: (enq) => <Badge tone="neutral" icon={false} className="whitespace-nowrap">{enq.category}</Badge> },
    { key: 'vehicle', label: 'Vehicle', hideNarrow: true, render: (enq) => enq.vehicle ? `${enq.vehicle.year} ${enq.vehicle.make} ${enq.vehicle.model}` : '—' },
    { key: 'status', label: 'Status', render: (enq) => <StatusBadge status={enq.status} /> },
    { key: 'assigned_name', label: 'Assigned', nowrap: true, render: (enq) => enq.assigned_name || (
      <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        <Button size="sm" variant="ghost" className="whitespace-nowrap !px-2" onClick={(e) => handleAssignToMe(enq.enquiry_id, e)} aria-label={`Assign "${enq.subject}" to me`} icon={<UserPlus aria-hidden="true" className="h-4 w-4" />}>Assign to me
        </Button>
      </span>
    ) },
    { key: 'message_count', label: 'Messages', align: 'right', hideNarrow: true },
    { key: 'updated_at', label: 'Updated', nowrap: true, render: (enq) => <span className="ae-tabular">{formatDate(enq.updated_at)}</span> },
  ];

  return (
    <div>
      <PageHeader eyebrow="Sales" title="Enquiries" description={!loading && !error ? `${total} total enquiries` : undefined} />

      <FilterBar>
        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <button key={f.value} type="button" aria-pressed={statusFilter === f.value} className={chip(statusFilter === f.value)}
              onClick={() => { setStatusFilter(f.value); setPage(1); }}>{f.label}</button>
          ))}
        </div>
        <FilterSelect id="enquiry-category" label="Filter by category" value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}>
          <option value="">All my categories</option>
          {categoriesFor(user).map((c) => <option key={c} value={c}>{c}</option>)}
        </FilterSelect>
        <button type="button" aria-pressed={assignedFilter === 'mine'} className={chip(assignedFilter === 'mine')}
          onClick={() => { setAssignedFilter(assignedFilter === 'mine' ? '' : 'mine'); setPage(1); }}>My assigned</button>
      </FilterBar>

      {actionError && <Alert tone="error" className="mb-4" onDismiss={() => setActionError("")}>{actionError}</Alert>}

      {loading ? <LoadingSpinner message="Loading enquiries…" rows={6} />
        : error ? <ErrorState message={error} onRetry={fetchData} />
          : enquiries.length === 0 ? <EmptyState {...emptyText('enquiries', { filter: Boolean(filtered), firstTime: { title: 'No enquiries yet', message: 'Customer messages appear here.' } })} />
            : (
              <DataTable caption="Enquiries" columns={columns} rows={enquiries} rowKey={(enq) => enq.enquiry_id} minTableWidth={760}
                onRowClick={(enq) => navigate(`/enquiries/${enq.enquiry_id}`)} rowLabel={(enq) => `Open enquiry: ${enq.subject}`}
                footer={totalPages > 1 && (
                  <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                    <span className="ae-tabular text-sm text-ink-muted">{rangeText(page, pageSize, total, 'enquiries')}</span>
                    <Pagination page={page} pages={totalPages} onChange={setPage} />
                  </div>
                )} />
            )}
    </div>
  );
}
