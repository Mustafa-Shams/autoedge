/**
 * Staff EnquiryThreadPage — thread detail with reply box per spec 11.5.
 * Shows customer info, vehicle reference, messages (customer vs staff styling),
 * "Assign to me" button, status updates, and reply box.
 * Phase 9b: same requests and rules; each message says who sent it in words with the time (shared date format);
 * kit reply box, badges and panels. Assign and status failures, which were silent, now show an error alert.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Send, UserPlus, Lock, LockOpen } from 'lucide-react';
import { getEnquiry, replyToEnquiry, updateEnquiry } from '../../api/enquiriesApi';
import { ENQUIRY_CATEGORIES, canSeeCategory } from '../../utils/enquiryCategories';
import { hasModuleAccess } from "../../utils/staffAccess";
import { useAuth } from '../../hooks/useAuth';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { Alert, Badge, Button, SlantButton, cx } from '../../ui/kit';
import BackButton from '../../components/common/BackButton';
import PageHeader from '../../components/common/PageHeader';
import Panel from '../../components/common/Panel';
import FormField from '../../components/common/FormField';
import StatusBadge from '../../components/common/StatusBadge';
import DetailList from '../../components/common/DetailList';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorState from '../../components/common/ErrorState';
import { loadErrorText } from '../../utils/listText';

export default function EnquiryThreadPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canReply = hasModuleAccess(user, "enquiries", true);
  const [enquiry, setEnquiry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [replyError, setReplyError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const messagesEndRef = useRef(null);

  const fetchThread = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getEnquiry(id);
      setEnquiry(res.data);
    } catch (err) {
      if (err.response?.status === 404) setError('Enquiry not found.');
      else if (err.response?.status === 403) setError('You do not have access to enquiries.');
      else setError(loadErrorText('this enquiry'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchThread();
  }, [fetchThread]);

  // Open a long thread at the newest message by scrolling the message box itself (never the page), so the box
  // keeps its top edge in view. A short thread fits its content and does not scroll.
  useEffect(() => {
    const box = messagesEndRef.current;
    if (box && enquiry?.messages?.length) box.scrollTop = box.scrollHeight;
  }, [enquiry?.messages?.length]);

  const handleReply = async (e) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) {
      setReplyError('Reply cannot be empty.');
      return;
    }
    try {
      setSending(true);
      setReplyError(null);
      await replyToEnquiry(id, { body: trimmed });
      setReplyText('');
      await fetchThread();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setReplyError(typeof detail === 'string' ? detail : 'Failed to send reply.');
    } finally {
      setSending(false);
    }
  };

  const handleAssignToMe = async () => {
    try {
      setActionError(null);
      await updateEnquiry(id, { assigned_to: user?.user_id });
      await fetchThread();
    } catch {
      setActionError('The enquiry could not be assigned to you. Try again.');
    }
  };

  const handleCategory = async (category) => {
    try {
      await updateEnquiry(id, { category });
      // Moving a thread to another team's category hands it over; leave if it is no longer ours.
      if (!canSeeCategory(user, category, enquiry.assigned_to)) navigate('/enquiries');
      else await fetchThread();
    } catch (err) {
      setReplyError(err.response?.data?.detail || 'Category could not be changed.');
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    try {
      setActionError(null);
      await updateEnquiry(id, { status: newStatus });
      await fetchThread();
    } catch {
      setActionError('The status could not be changed. Try again.');
    }
  };

  const back = <BackButton fallback="/enquiries" label="Back to Enquiries" className="mb-2" />;

  if (loading && !enquiry) return <div>{back}<LoadingSpinner message="Loading this enquiry…" rows={5} /></div>;

  if (error || !enquiry) {
    return (
      <div className="max-w-3xl">
        <PageHeader back={back} eyebrow="Enquiries" title={`Enquiry #${id}`} />
        <ErrorState message={error || 'Enquiry not found.'} onRetry={error === loadErrorText('this enquiry') ? fetchThread : undefined} />
      </div>
    );
  }

  const customerName = enquiry.customer?.full_name || 'Customer';
  // Short threads fit their content; longer ones scroll inside the box and open at the newest message.
  const longThread = (enquiry.messages || []).length > 3;

  return (
    <div>
      <PageHeader back={back} eyebrow={`Enquiry #${enquiry.enquiry_id}`} title={enquiry.subject}
        actions={<span className="flex flex-wrap gap-2"><StatusBadge status={enquiry.status} /><Badge tone="neutral" icon={false}>{enquiry.category}</Badge></span>} />

      {actionError && <Alert tone="error" className="mb-4" onDismiss={() => setActionError(null)}>{actionError}</Alert>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-4">
          <section ref={messagesEndRef} aria-label="Messages" tabIndex={longThread ? 0 : undefined}
            className={cx('space-y-4 rounded-ae border border-line bg-surface p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus sm:p-5',
              longThread && 'max-h-[min(520px,70dvh)] overflow-y-auto')}>
            {(enquiry.messages || []).length === 0 && <p className="text-sm text-ink-muted">No messages yet.</p>}
            <ol className="space-y-4">
              {(enquiry.messages || []).map((msg) => {
                const isStaff = msg.sender_type === 'staff';
                const who = isStaff ? (msg.sender_name || 'Staff') : customerName;
                return (
                  <li key={msg.message_id} className={cx('flex', isStaff ? 'justify-end' : 'justify-start')}>
                    <article className={cx('max-w-[85%] rounded-ae border p-4 sm:max-w-[75%]',
                      isStaff ? 'border-ink/15 bg-ink/[0.04]' : 'border-line bg-surface')}>
                      <header className="mb-1.5 flex flex-wrap items-baseline gap-x-2 text-xs">
                        <span className="font-semibold text-ink">{who}</span>
                        <span className="text-ink-muted">{isStaff ? 'Staff' : 'Customer'}</span>
                      </header>
                      <p className="whitespace-pre-line break-words text-sm leading-relaxed text-ink">{msg.body}</p>
                      <time dateTime={msg.created_at || undefined} className="ae-tabular mt-2 block text-xs text-ink-muted">
                        {msg.created_at ? formatDateTime(msg.created_at) : ''}
                      </time>
                    </article>
                  </li>
                );
              })}
            </ol>
          </section>

          {canReply && (
            <Panel title="Reply">
              <form onSubmit={handleReply} className="space-y-3">
                <FormField label="Your reply to the customer" error={replyError}
                  hint={'Your reply will set the status to "Answered" and notify the customer.'}>
                  <textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} rows={4}
                    placeholder="e.g. Thanks for your message. The car is available for a test drive on Saturday."
                    className="input resize-y" aria-invalid={Boolean(replyError)} />
                </FormField>
                <div className="flex justify-end">
                  <SlantButton type="submit" disabled={!replyText.trim()} loading={sending} loadingLabel="Sending…">
                    <Send aria-hidden="true" className="h-4 w-4" />Send reply
                  </SlantButton>
                </div>
              </form>
            </Panel>
          )}
        </div>

        <aside className="space-y-4" aria-label="Enquiry details">
          <Panel title="Customer">
            {enquiry.customer ? (
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-night text-sm font-bold text-white">
                  {enquiry.customer.full_name?.[0]?.toUpperCase() || 'C'}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{enquiry.customer.full_name}</span>
                  <span className="block break-all text-xs text-ink-muted">{enquiry.customer.email}</span>
                </span>
              </div>
            ) : <p className="text-sm text-ink-muted">Customer #{enquiry.customer_id}</p>}
          </Panel>

          {enquiry.vehicle && (
            <Panel title="Vehicle">
              <p className="text-sm font-semibold text-ink">{enquiry.vehicle.year} {enquiry.vehicle.make} {enquiry.vehicle.model}</p>
            </Panel>
          )}

          <Panel title="Assigned to">
            {enquiry.assigned_name ? <p className="text-sm text-ink">{enquiry.assigned_name}</p> : (
              <div className="space-y-2">
                <p className="text-sm text-ink-muted">Unassigned</p>
                <Button size="sm" variant="outline" disabled={!canReply} onClick={handleAssignToMe} icon={<UserPlus aria-hidden="true" className="h-4 w-4" />}>
                  Assign to me
                </Button>
              </div>
            )}
          </Panel>

          {canReply && (
            <Panel title="Actions">
              <div className="space-y-3">
                <FormField label="Category">
                  <select value={enquiry.category} onChange={(e) => handleCategory(e.target.value)} className="input">
                    {ENQUIRY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </FormField>
                {enquiry.status !== 'Closed' ? (
                  <Button variant="outline" size="sm" className="w-full" onClick={() => handleUpdateStatus('Closed')} icon={<Lock aria-hidden="true" className="h-4 w-4" />}>Close enquiry
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" className="w-full" onClick={() => handleUpdateStatus('Open')} icon={<LockOpen aria-hidden="true" className="h-4 w-4" />}>Re-open enquiry
                  </Button>
                )}
              </div>
            </Panel>
          )}

          <Panel title="Details">
            <DetailList className="!grid-cols-1" items={[
              { label: 'Enquiry ID', value: `#${enquiry.enquiry_id}`, tabular: true },
              { label: 'Messages', value: enquiry.message_count, tabular: true },
              { label: 'Created', value: enquiry.created_at ? formatDate(enquiry.created_at) : null, tabular: true },
              { label: 'Updated', value: enquiry.updated_at ? formatDate(enquiry.updated_at) : null, tabular: true },
            ]} />
          </Panel>
        </aside>
      </div>
    </div>
  );
}
