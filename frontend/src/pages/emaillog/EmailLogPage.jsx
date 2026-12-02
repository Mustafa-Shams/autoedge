/**
 * EmailLogPage — Staff view for the email outbox.
 *
 * Spec 7.9, 9 — manager only.
 * Shows all outgoing emails with status: Queued / Sent / Skipped / Failed (Suppressed on older rows), and the reason
 * a row was not sent (for example "Demo address, not sent") under its status.
 * Status filter tabs, paginated table with customer info and error details.
 * Phase 9c: same requests, filters, paging, test email and Retry. The row that used to expand now opens a kit
 * dialog with the same message and Retry button; dates in the shared format ("Nov 28, 2026, 5:31 PM").
 */
import { Link } from "react-router-dom";
import { useState, useEffect, useCallback } from 'react';
import { getEmailLog, retryEmail, sendTestEmail } from '../../api/emailLogApi';
import { apiError } from '../../utils/apiError';
import { RefreshCw, Send, RotateCcw } from 'lucide-react';
import { Alert, Button, DataTable, Modal, SlantButton } from '../../ui/kit';
import { formatDateTime } from '../../utils/formatters';
import { emptyText, loadErrorText } from '../../utils/listText';
import PageHeader from '../../components/common/PageHeader';
import FilterBar from '../../components/common/FilterBar';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import DetailList from '../../components/common/DetailList';
import FormField from '../../components/common/FormField';
import Panel from '../../components/common/Panel';
import ListFooter from '../../components/common/ListFooter';

/** Reason the server stores for a demo or reserved address (backend email_service.DEMO_ADDRESS). */
const DEMO_ADDRESS = 'Demo address, not sent';

const STATUS_TABS = [
  { key: null, label: 'All' },
  { key: 'Queued', label: 'Queued' },
  { key: 'Sent', label: 'Sent' },
  { key: 'Suppressed', label: 'Suppressed' },
  { key: 'Skipped', label: 'Skipped' },
  { key: 'Failed', label: 'Failed' },
];

const chip = (on) => `inline-flex min-h-[44px] items-center whitespace-nowrap rounded-ae-sm border px-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
  on ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink hover:border-ink'}`;

export default function EmailLogPage() {
  const [emails, setEmails] = useState([]);
  const [configured, setConfigured] = useState(null);
  const [retrying, setRetrying] = useState(null);
  const [retryError, setRetryError] = useState(null);
  const [recipient, setRecipient] = useState('');
  const [sending, setSending] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [openId, setOpenId] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = { page, page_size: pageSize };
      if (statusFilter) params.status = statusFilter;
      const res = await getEmailLog(params);
      setEmails(res.data.items || []);
      setTotal(res.data.total || 0);
      setConfigured(res.data.provider_configured);
    } catch {
      setError(loadErrorText('the email log'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function handleRetry(id) {
    setRetrying(id);
    setRetryError(null);
    try {
      await retryEmail(id);
      await fetchData();
    } catch (err) {
      setRetryError(err.response?.data?.detail || 'Email retry failed.');
    } finally {
      setRetrying(null);
    }
  }

  async function handleTest(event) {
    event.preventDefault();
    setSending(true);
    setTestResult(null);
    try {
      const response = await sendTestEmail(recipient.trim());
      setTestResult(response.data);
    } catch (err) {
      const result = err.response?.data;
      setTestResult(result?.status ? result : { detail: apiError(err, 'Could not run the email test.') });
    } finally {
      setSending(false);
      await fetchData();
    }
  }

  const handleFilterChange = (key) => {
    setStatusFilter(key);
    setPage(1);
  };

  const message = (e) => e.error_message || (e.status === "Suppressed" ? "Email suppressed for a demo or test address." : e.status);

  const columns = [
    { key: 'subject', label: 'Email', primary: true, render: (e) => (
      <span className="block min-w-0">
        <span className="ae-cell-clip block max-w-[14rem] truncate font-semibold text-ink" title={e.subject || undefined}>{e.subject || '—'}</span>
        <span className="ae-tabular block text-xs text-ink-muted">#{e.email_id}</span>
      </span>
    ) },
    { key: 'to_email', label: 'To', wide: true, render: (e) => (
      <span className="block min-w-0">
        <span className="block max-w-[13rem] truncate text-ink" title={e.to_email || undefined}>{e.to_email || '—'}</span>
        {e.customer_name && <span className="block text-xs text-ink-muted">{e.customer_name}</span>}
      </span>
    ) },
    { key: 'status', label: 'Status', render: (e) => (
      <span className="block min-w-0">
        <StatusBadge status={e.status} />
        {/* Why it did not go out (e.g. "Demo address, not sent"), so the reason shows without opening the row. */}
        {e.error_message && e.status !== 'Sent' && (
          <span className="ae-cell-clip mt-1 block max-w-[14rem] truncate text-xs text-ink-muted" title={e.error_message}>{e.error_message}</span>
        )}
      </span>
    ) },
    // Phase 10 fixes: one line in the table only; in the card list the date may wrap inside its cell instead of
    // running to (and past) the card's edge.
    { key: 'created_at', label: 'Created', render: (e) => <span className="ae-tabular ae-nowrap-table">{formatDateTime(e.created_at)}</span> },
    { key: 'sent_at', label: 'Sent', hideNarrow: true, render: (e) => <span className="ae-tabular ae-nowrap-table">{e.sent_at ? formatDateTime(e.sent_at) : '—'}</span> },
    // Phase 10: the deal link is its own column, so it is never inside the card's open button (nested controls).
    { key: 'deal_id', label: 'Deal', nowrap: true, render: (e) => e.deal_id
      ? <Link className="ae-link inline-flex min-h-[44px] items-center font-semibold min-[880px]:min-h-0" onClick={(ev) => ev.stopPropagation()} to={`/deals/${e.deal_id}`}>#{e.deal_id}</Link>
      : '—' },
  ];

  const open = emails.find((e) => e.email_id === openId) || null;
  // F1: password reset emails carried a one-time link that was never stored, so they cannot be resent.
  // A demo address is never sent, so Retry would only skip it again.
  const canRetry = open && !open.is_sensitive && ["Failed", "Skipped"].includes(open.status) && open.error_message !== DEMO_ADDRESS;

  return (
    <div>
      <PageHeader eyebrow="Administration" title="Email log" description="All outgoing email notifications and their delivery status"
        actions={<Button variant="outline" size="sm" onClick={fetchData} disabled={loading} icon={<RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}>Refresh</Button>} />

      {configured === false && <Alert tone="warning" className="mb-5" role="status">Email delivery is not configured</Alert>}

      <Panel title="Send a test email" className="mb-6">
        <form onSubmit={handleTest} className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <FormField label="Test recipient" required className="w-full sm:max-w-sm">
            <input type="email" required maxLength={150} value={recipient} onChange={(event) => setRecipient(event.target.value)}
              className="input" autoComplete="email" placeholder="e.g. name@example.com" />
          </FormField>
          <Button type="submit" loading={sending} icon={<Send aria-hidden="true" className="h-4 w-4" />}>Send test email</Button>
        </form>
        {testResult && (
          <div role="status" className="mt-4 rounded-ae-sm border border-line bg-ink/[0.02] p-3 text-sm text-ink">
            {testResult.provider_status != null ? (
              <>
                <p className="font-semibold">Provider response · HTTP {testResult.provider_status}</p>
                <pre className="mt-2 whitespace-pre-wrap break-all text-xs">{testResult.provider_body || '(empty body)'}</pre>
              </>
            ) : <p>{testResult.detail}</p>}
          </div>
        )}
      </Panel>

      <FilterBar>
        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button key={tab.label} type="button" aria-pressed={statusFilter === tab.key} className={chip(statusFilter === tab.key)}
              onClick={() => handleFilterChange(tab.key)}>{tab.label}</button>
          ))}
        </div>
      </FilterBar>

      {retryError && !open && <Alert tone="error" className="mb-4" onDismiss={() => setRetryError(null)}>{retryError}</Alert>}

      {loading ? <LoadingSpinner message="Loading the email log…" rows={6} />
        : error ? <ErrorState message={error} onRetry={fetchData} />
          : emails.length === 0 ? <EmptyState {...emptyText('emails', { filter: Boolean(statusFilter), firstTime: { title: 'No emails yet', message: 'No outgoing emails have been queued yet.' } })} />
            : (
              <DataTable caption="Email log" columns={columns} rows={emails} rowKey={(e) => e.email_id}
                onRowClick={(e) => { setRetryError(null); setOpenId(e.email_id); }} rowLabel={(e) => `View email #${e.email_id}: ${e.subject}`}
                footer={<ListFooter page={page} pageSize={pageSize} total={total} noun="emails" onPage={setPage} />} />
            )}

      <Modal open={Boolean(open)} onClose={() => setOpenId(null)} size="md" eyebrow={open ? `Email #${open.email_id}` : ''} title={open?.subject || 'Email'}
        footer={open && (
          <>
            <SlantButton variant="outline" arrow={false} onClick={() => setOpenId(null)}>Close</SlantButton>
            {canRetry && <SlantButton loading={retrying === open.email_id} loadingLabel="Retrying…" disabled={retrying !== null && retrying !== open.email_id}
              onClick={() => handleRetry(open.email_id)}><RotateCcw aria-hidden="true" className="h-4 w-4" />Retry</SlantButton>}
          </>
        )}>
        {open && (
          <div className="space-y-5">
            <StatusBadge status={open.status} />
            <p className="whitespace-pre-wrap break-words rounded-ae-sm border border-line bg-ink/[0.02] p-3 text-sm text-ink">{message(open)}</p>
            <DetailList className="!grid-cols-1" items={[
              { label: 'To', value: open.to_email }, { label: 'Customer', value: open.customer_name },
              { label: 'Created', value: formatDateTime(open.created_at), tabular: true },
              { label: 'Sent', value: open.sent_at ? formatDateTime(open.sent_at) : null, tabular: true },
              ...(open.deal_id ? [{ label: 'Deal', value: <Link className="ae-link" to={`/deals/${open.deal_id}`}>Deal #{open.deal_id}</Link> }] : []),
            ]} />
            {open.is_sensitive && <Alert tone="info">The content of this email is hidden: it contained a one-time password link. To send another, use “Send password reset link” on the customer’s page.</Alert>}
            {retryError && <Alert tone="error">{retryError}</Alert>}
          </div>
        )}
      </Modal>
    </div>
  );
}
