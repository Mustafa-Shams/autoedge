/**
 * DealsPage — the customer's vehicle deals and one deal's history (Phase 8: kit styling, one Back link).
 * Same queries (GET /store/deals, /store/deals/:id), paging (offset ±50), enquiry linking and links.
 */
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import api from '../../api/axiosInstance';
import useAuth from '../../hooks/useAuth';
import BackButton from '../../components/common/BackButton';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatAccountDateTime } from '../../utils/accountDates';
import { Alert, Badge, Icons, Select, SlantButton } from '../../ui/kit';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const base = '/account/deals';
const endpoint = '/store/deals';

export default function DealsPage() {
  const { id } = useParams();
  const [linkError, setLinkError] = useState('');
  const [linking, setLinking] = useState(false);
  const [params, setParams] = useSearchParams();
  const viewer = useAuth().customer?.customer_id;
  const offset = Math.max(0, Number(params.get('offset')) || 0);
  const query = useQuery({ queryKey: ['deal-history', viewer, id, offset],
    queryFn: async () => (await api.get(id ? endpoint + '/' + id : endpoint, { params: { offset } })).data });

  const back = id ? <BackButton fallback={base} label="Back to deals" /> : <BackButton fallback="/account" label="Back to Account" />;

  if (query.isPending) return <div>{back}<LoadingSpinner text="Loading deals…" /></div>;
  if (query.isError) {
    return (
      <div className="space-y-4">{back}
        <Alert tone="error" actions={<button type="button" className="ae-link font-semibold" onClick={() => query.refetch()}>Retry</button>}>
          Could not load this deal history.
        </Alert>
      </div>
    );
  }
  const data = query.data;

  if (!id) {
    return (
      <section className="space-y-6">
        {back}
        <header><p className="ae-label text-ink-muted">My account</p><h1 className="mt-2">Deals</h1></header>
        {!data.items.length && (
          <EmptyState title="No vehicle deals yet" description="No vehicle deals yet. Reserve or buy a car and its deal appears here."
            actionLabel="Browse cars" actionTo="/cars" />
        )}
        <ul className="space-y-3">
          {data.items.map((d) => (
            <li key={d.id}>
              <Link to={base + '/' + d.id} className="flex items-center justify-between gap-4 rounded-ae border border-line p-5 transition-colors hover:border-ink">
                <span className="min-w-0">
                  <span className="block font-semibold">Deal #{d.id} · {d.vehicle}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted">{d.customer} · <Badge tone="info">{d.stage}</Badge></span>
                </span>
                <Icons.ChevronRight className="h-5 w-5 shrink-0 text-ink-muted" />
              </Link>
            </li>
          ))}
        </ul>
        <nav className="flex gap-4" aria-label="Pages">
          {offset > 0 && <SlantButton variant="outline" arrow={false} onClick={() => setParams({ offset: Math.max(0, offset - 50) })}>Previous</SlantButton>}
          {data.more && <SlantButton variant="outline" arrow={false} onClick={() => setParams({ offset: offset + 50 })}>Next</SlantButton>}
        </nav>
      </section>
    );
  }

  const figures = [['Vehicle price', data.price], ['Deposit paid', data.deposit], ['Verified trade-in credit', data.credit],
    ['Remaining balance', data.due], ['Refund if hold is cancelled', data.refund]].filter(([, v]) => v != null);

  return (
    <section className="space-y-8">
      {back}
      <header>
        <p className="ae-label text-ink-muted">Deal #{data.id}</p>
        <h1 className="mt-2">{data.vehicle}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-ink-muted">{data.customer} · <Badge tone="info">{data.stage}</Badge></p>
        {data.sales_contact && <p className="mt-1 text-sm text-ink-muted">Sales contact · {data.sales_contact}</p>}
      </header>

      <div className="space-y-4 rounded-ae border border-line p-6">
        <Alert tone="info" title="Next step">{data.next_action}</Alert>
        <dl className="divide-y divide-line">
          {figures.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
              <dt className="text-ink-muted">{k}</dt><dd className="ae-tabular font-semibold">{money.format(v)}</dd>
            </div>
          ))}
        </dl>
        {data.expires_at && <p className="text-sm text-ink-muted">Hold expires {formatAccountDateTime(data.expires_at)}</p>}
        {data.credits.map((t) => <p key={t.id} className="text-sm">Trade-in #{t.id} · {t.status} · <span className="ae-tabular">{money.format(t.value)}</span></p>)}
        {data.links.length > 0 && (
          <nav className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap" aria-label="Deal actions">
            {data.links.map((l, i) => (
              <SlantButton key={l.path} as={Link} to={l.path} variant={i === 0 ? 'primary' : 'outline'} arrow={false} className="w-full justify-center sm:w-auto">{l.label}</SlantButton>
            ))}
          </nav>
        )}
      </div>

      {data.unlinked_enquiries?.length > 0 && (
        <form className="space-y-3 rounded-ae border border-line p-6" onSubmit={async (event) => {
          event.preventDefault();
          const enquiry = new FormData(event.currentTarget).get('enquiry');
          setLinking(true);
          setLinkError('');
          try { await api.post(endpoint + '/' + id + '/enquiries/' + enquiry); await query.refetch(); }
          catch { setLinkError('Could not link this enquiry. Refresh the deal and try again.'); }
          finally { setLinking(false); }
        }}>
          <Select id="deal-enquiry" name="enquiry" required defaultValue="" label="Link an earlier general enquiry">
            <option value="" disabled>Choose a conversation</option>
            {data.unlinked_enquiries.map((e) => <option key={e.id} value={e.id}>#{e.id} · {e.subject}</option>)}
          </Select>
          <SlantButton type="submit" variant="outline" arrow={false} loading={linking} loadingLabel="Linking…">Link conversation</SlantButton>
          {linkError && <Alert tone="error">{linkError}</Alert>}
        </form>
      )}

      <section aria-labelledby="history-title">
        <h2 id="history-title" className="ae-display text-2xl uppercase">Deal history</h2>
        {data.events.length ? (
          <ol className="mt-4 border-l-2 border-line pl-6">
            {data.events.map((e, i) => (
              <li key={i} className="relative pb-6 last:pb-0">
                <span aria-hidden="true" className="absolute -left-[1.95rem] top-1 h-3 w-3 rounded-full border-2 border-paper bg-accent" />
                <time dateTime={e.at} className="text-sm text-ink-muted">{formatAccountDateTime(e.at)}</time>
                <p className="font-semibold">{e.path ? <Link className="ae-link" to={e.path}>{e.title}</Link> : e.title}</p>
                <p className="whitespace-pre-wrap break-words text-sm text-ink-muted">{e.detail}</p>
              </li>
            ))}
          </ol>
        ) : <p className="mt-4 text-sm text-ink-muted">No dated activity to display.</p>}
      </section>
    </section>
  );
}
