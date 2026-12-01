/**
 * EnquiryDetailPage — full thread view per spec 7.5.
 * Shows messages (customer vs staff with different alignment/styling),
 * reply text area, close/re-open button, vehicle reference card.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getEnquiry, replyToEnquiry, closeEnquiry } from '../../api/storeApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import BackButton from '../../components/common/BackButton';
import { formatAccountDateTime, formatAccountRelative } from '../../utils/accountDates';
import StatusBadge from '../../components/common/StatusBadge';
import { Alert, Badge, CarImage, SlantButton, Textarea } from '../../ui/kit';


export default function EnquiryDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [enquiry, setEnquiry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [replyError, setReplyError] = useState(null);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [closing, setClosing] = useState(false);
  const messagesEndRef = useRef(null);

  const fetchThread = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getEnquiry(id);
      setEnquiry(res.data);
    } catch (err) {
      if (err.response?.status === 404) {
        setError('Enquiry not found.');
      } else {
        setError('Failed to load enquiry.');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchThread();
  }, [fetchThread]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (enquiry?.messages?.length) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [enquiry?.messages?.length]);

  const handleReply = async (e) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (trimmed.length < 1) {
      setReplyError('Reply cannot be empty.');
      return;
    }

    try {
      setSending(true);
      setReplyError(null);
      await replyToEnquiry(id, { body: trimmed });
      setReplyText('');
      // Re-fetch the entire thread to get updated status and messages
      await fetchThread();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setReplyError(typeof detail === 'string' ? detail : 'Failed to send reply.');
    } finally {
      setSending(false);
    }
  };

  const handleClose = async () => {
    try {
      setClosing(true);
      await closeEnquiry(id);
      setShowCloseConfirm(false);
      await fetchThread();
    } catch {
      // silently handle
    } finally {
      setClosing(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading enquiry…" />;
  if (error === 'Enquiry not found.' || (!error && !enquiry)) {
    return (
      <EmptyState
        title="Enquiry not found"
        description="This enquiry may have been removed."
        action={() => navigate('/account/enquiries')}
        actionLabel="Back to enquiries"
      />
    );
  }
  if (error) {
    return (
      <div className="space-y-4">
        <BackButton fallback="/account/enquiries" label="Back to Enquiries" />
        <Alert tone="error" actions={<button type="button" className="ae-link font-semibold" onClick={() => fetchThread()}>Retry</button>}>{error}</Alert>
      </div>
    );
  }

  const messages = enquiry.messages || [];
  const closed = enquiry.status === 'Closed';

  return (
    <div className="max-w-3xl space-y-6">
      <BackButton fallback="/account/enquiries" label="Back to Enquiries" />

      {/* Header */}
      <header className="rounded-ae border border-line p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="ae-label text-ink-muted">Enquiry</p>
            <h1 className="mt-2 break-words">{enquiry.subject}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatusBadge status={enquiry.status} />
              {enquiry.category && <Badge tone="neutral" icon={false}>Category: {enquiry.category}</Badge>}
            </div>
            <p className="mt-3 text-sm text-ink-muted">
              Started {formatAccountRelative(enquiry.created_at)} · {enquiry.message_count} message{enquiry.message_count !== 1 ? 's' : ''}
            </p>
            {(enquiry.deal_id || enquiry.sale_id) && (
              <p className="mt-2 flex flex-wrap gap-x-4 text-sm">
                {enquiry.deal_id && <Link className="ae-link inline-flex min-h-[44px] items-center font-semibold" to={`/account/deals/${enquiry.deal_id}`}>Deal #{enquiry.deal_id}</Link>}
                {enquiry.sale_id && <Link className="ae-link inline-flex min-h-[44px] items-center font-semibold" to={`/account/purchases#sale-${enquiry.sale_id}`}>View purchase receipt</Link>}
              </p>
            )}
          </div>
          {!closed && (
            <SlantButton variant="outline" arrow={false} onClick={() => setShowCloseConfirm(true)}>Close Enquiry</SlantButton>
          )}
        </div>

        {/* Vehicle reference card */}
        {enquiry.vehicle && (
          <Link to={`/cars/${enquiry.vehicle.vehicle_id}`} className="group mt-5 flex items-center gap-4 border-t border-line pt-5">
            <CarImage src={enquiry.vehicle.main_image_url} alt="" preset="thumb" sizes="80px" markHeight={24} className="aspect-[4/3] w-20 shrink-0 rounded-ae-sm" />
            <span>
              <span className="block text-sm font-semibold group-hover:text-accent">{enquiry.vehicle.year} {enquiry.vehicle.make} {enquiry.vehicle.model}</span>
              <span className="block text-xs text-ink-muted">View vehicle</span>
            </span>
          </Link>
        )}
      </header>

      {/* Messages thread: every message says who sent it in text */}
      <section aria-label="Messages">
        {messages.length === 0 ? (
          <p className="rounded-ae border border-dashed border-line px-5 py-8 text-center text-sm text-ink-muted">No messages yet.</p>
        ) : (
          <ol className="space-y-3">
            {messages.map((msg) => {
              const isCustomer = msg.sender_type === 'customer';
              return (
                <li key={msg.message_id} className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}>
                  <article className={`max-w-[85%] rounded-ae border p-4 ${isCustomer ? 'border-ink/20 bg-ink/[0.04]' : 'border-line bg-paper'}`}>
                    <header className="flex flex-wrap items-baseline gap-x-2 text-xs">
                      <span className="font-semibold text-ink">{isCustomer ? 'You' : (msg.sender_name || 'AutoEdge')}</span>
                      <span className="ae-label text-ink-muted">{isCustomer ? 'Customer' : 'Staff'}</span>
                    </header>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink">{msg.body}</p>
                    <p className="mt-2 text-xs text-ink-muted"><time dateTime={msg.created_at}>{formatAccountDateTime(msg.created_at)}</time></p>
                  </article>
                </li>
              );
            })}
          </ol>
        )}
        <div ref={messagesEndRef} />
      </section>

      {/* Reply box */}
      <section aria-labelledby="reply-title" className="rounded-ae border border-line p-5 sm:p-6">
        <h2 id="reply-title" className="ae-display text-xl uppercase">{closed ? 'Re-open with a reply' : 'Reply'}</h2>
        {closed && <Alert tone="info" className="mt-3">This enquiry is closed. Send a reply to re-open it.</Alert>}
        <form onSubmit={handleReply} className="mt-4 space-y-4">
          <Textarea id="enquiry-reply" label="Your message" value={replyText} rows={4}
            onChange={(e) => { setReplyText(e.target.value); if (replyError) setReplyError(null); }}
            placeholder={closed ? 'Type a message to re-open this enquiry…' : 'Type your reply…'}
            error={replyError || undefined} />
          <SlantButton type="submit" loading={sending} loadingLabel="Sending…" disabled={sending || !replyText.trim()}>Send Reply</SlantButton>
        </form>
      </section>

      {/* Close confirm dialog */}
      <ConfirmDialog
        isOpen={showCloseConfirm}
        onClose={() => setShowCloseConfirm(false)}
        onConfirm={handleClose}
        title="Close this enquiry?"
        message="You can re-open it later by sending a new reply."
        confirmLabel={closing ? 'Closing…' : 'Close Enquiry'}
        confirmVariant="danger"
      />
    </div>
  );
}
