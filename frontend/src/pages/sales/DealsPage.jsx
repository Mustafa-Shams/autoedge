import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Clock, Link2 } from 'lucide-react';
import api from '../../api/axiosInstance';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency } from '../../utils/formatters';
import { formatDisplayDateTime } from '../../utils/displayDates';
import { Alert, Button, DataTable, pageSlice } from '../../ui/kit';
import ListFooter from '../../components/common/ListFooter';
import PageHeader from '../../components/common/PageHeader';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Panel from '../../components/common/Panel';
import TotalsList from '../../components/common/TotalsList';
import FormField from '../../components/common/FormField';
import { emptyText, loadErrorText } from '../../utils/listText';

const base = '/deals';
const endpoint = '/api/v1/deals';

/* Deals (Phase 9b): same requests, offset paging, enquiry linking and links; kit table, panels and a dated timeline. */
export default function DealsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [linkError, setLinkError] = useState('');
  const [linking, setLinking] = useState(false);
  const [page, setPage] = useState(1);
  const viewer = useAuth().user?.user_id;
  // The list endpoint returns 50 deals at a time with a "more" flag and no total: read every chunk once and page
  // the whole list in the browser (10 per page) so the count is exact. The detail request is unchanged.
  const query = useQuery({ queryKey: ['deal-history', viewer, id],
    queryFn: async () => {
      if (id) return (await api.get(endpoint + '/' + id)).data;
      const items = [];
      for (let offset = 0; ; ) {
        const data = (await api.get(endpoint, { params: { offset } })).data;
        items.push(...data.items);
        if (!data.more || !data.items.length) return { items };
        offset += data.items.length;
      }
    } });

  if (!id) {
    const data = query.data;
    const paged = pageSlice(data?.items, page, 10);
    return (
      <div>
        <PageHeader eyebrow="Sales" title="Deals" description="Every vehicle deal from first contact to pickup." />
        {query.isPending ? <LoadingSpinner message="Loading deals…" rows={6} />
          : query.isError ? <ErrorState message={loadErrorText('deals')} onRetry={() => query.refetch()} />
            : !data.items.length ? <EmptyState {...emptyText('vehicle deals')} />
              : (
                <DataTable caption="Deals" rows={paged.rows} rowKey={(d) => d.id}
                  onRowClick={(d) => navigate(base + '/' + d.id)} rowLabel={(d) => `Open deal #${d.id}, ${d.vehicle}`}
                  columns={[
                    { key: 'id', label: 'Deal', primary: true, render: (d) => (
                      <span className="block min-w-0"><span className="block font-semibold text-ink">{d.vehicle}</span>
                        <span className="ae-tabular block text-xs text-ink-muted">Deal #{d.id}</span></span>) },
                    { key: 'customer', label: 'Customer' },
                    { key: 'stage', label: 'Stage', render: (d) => <StatusBadge status={d.stage} /> },
                  ]}
                  footer={<ListFooter page={paged.page} pageSize={10} total={paged.total} noun="deals" onPage={setPage} />} />
              )}
      </div>
    );
  }

  const back = (
    <Link to={base} className="mb-2 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-ink-muted hover:text-ink">
      <ChevronLeft aria-hidden="true" className="h-4 w-4" />All deals
    </Link>
  );
  if (query.isPending) return <div>{back}<LoadingSpinner message="Loading this deal…" rows={6} /></div>;
  if (query.isError) return (
    <div className="max-w-4xl">
      <PageHeader back={back} eyebrow="Deals" title={`Deal #${id}`} />
      <ErrorState message={loadErrorText('this deal')} onRetry={() => query.refetch()} />
    </div>
  );
  const data = query.data;
  const money = [['Vehicle price', data.price], ['Deposit paid', data.deposit], ['Verified trade-in credit', data.credit],
    ['Remaining balance', data.due], ['Refund if hold is cancelled', data.refund]].filter(([, v]) => v != null);

  return (
    <div className="max-w-4xl">
      <PageHeader back={back} eyebrow={`Deal #${data.id}`} title={data.vehicle}
        description={[data.customer, data.sales_contact && `Sales contact · ${data.sales_contact}`].filter(Boolean).join(' · ')}
        actions={<StatusBadge status={data.stage} />} />

      <div className="space-y-6">
        <Panel title="Next step">
          <p className="text-base font-semibold text-ink">{data.next_action}</p>
          {money.length > 0 && <TotalsList className="mt-4" rows={money.map(([label, amount]) => ({ label, amount }))} />}
          {data.expires_at && (
            <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-muted">
              <Clock aria-hidden="true" className="h-4 w-4" />Hold expires {formatDisplayDateTime(data.expires_at)}
            </p>
          )}
          {data.credits.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-ink">
              {data.credits.map(t => <li key={t.id}>Trade-in #{t.id} · {t.status} · <span className="ae-tabular">{formatCurrency(t.value)}</span></li>)}
            </ul>
          )}
          {data.links.length > 0 && (
            <nav aria-label="Deal records" className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              {data.links.map(l => <Link key={l.path} className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold" to={l.path}>{l.label}</Link>)}
            </nav>
          )}
        </Panel>

        {data.unlinked_enquiries?.length > 0 && (
          <Panel title="Link a conversation">
            <form className="space-y-3" onSubmit={async event => {
              event.preventDefault();
              const enquiry = new FormData(event.currentTarget).get('enquiry');
              setLinking(true);
              setLinkError('');
              try { await api.post(endpoint + '/' + id + '/enquiries/' + enquiry); await query.refetch(); }
              catch { setLinkError("Could not link this enquiry. Refresh the deal and try again."); }
              finally { setLinking(false); }
            }}>
              <FormField label="Link an earlier general enquiry" required>
                <select required name="enquiry" defaultValue="" className="input">
                  <option value="" disabled>Choose a conversation</option>
                  {data.unlinked_enquiries.map(e => <option key={e.id} value={e.id}>#{e.id} · {e.subject}</option>)}
                </select>
              </FormField>
              <Button type="submit" variant="outline" size="sm" loading={linking} icon={<Link2 aria-hidden="true" className="h-4 w-4" />}>Link conversation</Button>
              {linkError && <Alert tone="error">{linkError}</Alert>}
            </form>
          </Panel>
        )}

        <Panel title="Deal history">
          {!data.events.length ? <p className="text-sm text-ink-muted">No dated activity to display.</p> : (
            <ol className="relative space-y-5 border-l border-line pl-5">
              {data.events.map((e, i) => (
                <li key={i} className="relative">
                  <span aria-hidden="true" className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-accent" />
                  <time dateTime={e.at} className="ae-tabular text-sm text-ink-muted">{formatDisplayDateTime(e.at)}</time>
                  <p className="font-semibold text-ink">{e.path ? <Link className="ae-link" to={e.path}>{e.title}</Link> : e.title}</p>
                  {e.detail && <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-ink">{e.detail}</p>}
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </div>
  );
}
