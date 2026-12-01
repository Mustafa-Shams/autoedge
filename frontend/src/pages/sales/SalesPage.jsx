import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../hooks/useAuth";
import { hasModuleAccess } from "../../utils/staffAccess";
import { Plus, Clock, MessageSquare, ChevronLeft, ChevronRight } from "lucide-react";
import { salesApi } from "../../api/salesApi";
import { Alert, Button, DataTable, SlantButton, pageSlice } from "../../ui/kit";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import PageHeader from "../../components/common/PageHeader";
import FilterBar, { FilterSelect } from "../../components/common/FilterBar";
import FormField from "../../components/common/FormField";
import Disclosure from "../../components/common/Disclosure";
import { formatCurrency, formatDate } from "../../utils/formatters";
import { formatDisplayDateTime } from "../../utils/displayDates";
import { emptyText, loadErrorText } from "../../utils/listText";
import ListFooter from "../../components/common/ListFooter";

const PAGE_SIZE = 10;
const ALL_ROWS = 1000; // the endpoint has no total: fetch the list once and page it in the browser
const STATUS_OPTIONS = ["", "Pending", "Completed", "Cancelled"];

/* Sales and pickups (Phase 9b): same list, filters and pickup steps (payment, deadline, VIN handover, refund,
 * messages) with the same requests; kit table, disclosures, fields and alerts. */
const COLUMNS = [
  { key: "vehicle_info", label: "Sale", primary: true, render: (row) => (
    <span className="block min-w-0">
      <span className="block font-semibold text-ink">{row.vehicle_info ?? `Vehicle #${row.vehicle_id}`}</span>
      <span className="block text-xs text-ink-muted">{row.customer_name ?? `Customer #${row.customer_id}`} · <span className="ae-tabular">Sale #{row.sale_id}</span></span>
    </span>
  ) },
  { key: "staff_name", label: "Staff", hideNarrow: true,
    render: (row) => row.staff_name ?? (row.staff_id ? `Staff #${row.staff_id}` : "Self-service") },
  { key: "sale_price", label: "Price", align: "right", nowrap: true, render: (row) => formatCurrency(row.sale_price) },
  { key: "payment_type", label: "Payment", hideNarrow: true },
  { key: "sale_date", label: "Date", nowrap: true, render: (row) => <span className="ae-tabular">{formatDate(row.sale_date)}</span> },
  { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
];

function PickupCell({ sale, user, refresh }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event, action) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = form.tagName === "FORM" ? new FormData(form) : null;
    setBusy(true);
    setError("");
    try {
      if (action === "message") {
        const id = sale.enquiry_id || (await salesApi.conversation(sale.sale_id)).enquiry_id;
        navigate(`/enquiries/${id}`);
        return;
      }
      if (action === "payment") {
        await salesApi.verifyPayment(sale.sale_id, {
          cash_received: data.get("cash"), external_funding: data.get("funding") || "0",
          reference: data.get("reference"), trade_received: data.has("trade"),
        });
      } else if (action === "deadline") {
        await salesApi.schedulePickup(sale.sale_id, new Date(data.get("deadline")).toISOString());
      } else if (action === "refund") {
        await salesApi.approveRefund(sale.sale_id, data.has("trade"));
      } else if (action === "decline") {
        await salesApi.declineRefund(sale.sale_id, data.get("reason"));
      } else {
        await salesApi.handover(sale.sale_id, data.get("vin"), data.get("settlement"));
      }
      await refresh();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not save. Refresh and try again.");
    } finally { setBusy(false); }
  }
  // Phase 10 fixes (owner's choice: no new action): a sale recorded by staff has no deal, so the backend has no pickup
  // or showroom-payment step for it. Say so instead of an unexplained "—".
  if (!sale.pickup_status) return sale.status === "Pending"
    ? <p className="max-w-xs text-sm text-ink-muted">Recorded by staff: no pickup steps. Showroom payment verification is only for storefront purchases.</p>
    : "—";
  const awaiting = sale.pickup_status === "Awaiting pickup";
  const canWrite = hasModuleAccess(user, "sales", true);
  const label = `sale #${sale.sale_id}`;
  return <div className="min-w-0 space-y-2 md:min-w-[14rem] md:max-w-xs">
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <StatusBadge status={awaiting && !sale.payment_verified ? "Awaiting payment verification" : sale.pickup_status} />
      {sale.deal_id && <Link className="ae-link inline-flex min-h-[44px] items-center text-sm font-semibold" to={`/deals/${sale.deal_id}`}>Deal #{sale.deal_id}</Link>}
    </div>
    {sale.commission_details && <Disclosure summary={<>Commission <span className="ae-tabular">{formatCurrency(sale.commission_details.amount)}</span></>}>
      <p className="text-sm text-ink">{sale.commission_details.owner} · <span className="ae-tabular">{sale.commission_details.rate}%</span> · {sale.commission_details.status}</p>
      <p className="text-sm text-ink-muted">{sale.commission_details.evidence}</p></Disclosure>}
    {!sale.staff_id && sale.pickup_status === "Collected" && <p className="text-sm text-ink-muted">Self-service · no individual commission</p>}
    {awaiting && canWrite && !sale.payment_verified && <Disclosure summary="Verify showroom payment">
      <form className="space-y-3" onSubmit={e => submit(e, "payment")}>
        <p className="text-sm text-ink">Remaining balance <span className="ae-tabular font-semibold">{formatCurrency(sale.balance_due_at_showroom)}</span></p>
        <FormField label="Cash received" required><input className="input" type="number" name="cash" min="0" step="0.01" required placeholder="e.g. 1500.00" /></FormField>
        {sale.payment_type !== "Cash" && <FormField label="Confirmed lender funding" required><input className="input" type="number" name="funding" min="0" step="0.01" required placeholder="e.g. 20000.00" /></FormField>}
        <FormField label="Receipt or funding reference" required><input className="input" name="reference" required maxLength={100} placeholder="e.g. RCPT-1042" /></FormField>
        {sale.trade_in_id && <label className="flex items-start gap-2 text-sm text-ink"><input type="checkbox" required name="trade" className="mt-0.5 h-5 w-5 accent-accent" /> I verified physical custody of trade-in #{sale.trade_in_id}.</label>}
        <Button type="submit" size="sm" loading={busy} aria-label={`Verify payment received for ${label}`}>Verify payment received</Button>
      </form></Disclosure>}
    {awaiting && !sale.refund_requested && canWrite && <Disclosure summary="Pickup arrangements">
      {sale.pickup_deadline && <p className="text-sm text-ink">Collect by <span className="ae-tabular">{formatDisplayDateTime(sale.pickup_deadline)}</span></p>}
      <form className="space-y-3" onSubmit={e => submit(e, "deadline")}>
        <FormField label="Collect by (local time)" required><input className="input" name="deadline" required type="datetime-local" /></FormField>
        <Button type="submit" size="sm" variant="outline" loading={busy}>Save pickup deadline</Button>
      </form>
      {sale.payment_verified && <form className="space-y-3 border-t border-line pt-3" onSubmit={e => submit(e, "handover")}>
        {Number(sale.excess_at_pickup) > 0 && <FormField label={<>Receipt for separate payment of <span className="ae-tabular">{formatCurrency(sale.excess_at_pickup)}</span> to the customer</>} required><input className="input" name="settlement" maxLength={100} required placeholder="e.g. RCPT-1043" /></FormField>}
        <FormField label={`VIN on unit #${sale.unit_id}`} required hint="17 characters, without I, O or Q."><input className="input uppercase" name="vin" required maxLength={17} pattern="[A-HJ-NPR-Za-hj-npr-z0-9]{17}" title="17 characters excluding I, O and Q" placeholder="e.g. 17-character VIN" /></FormField>
        <Button type="submit" size="sm" loading={busy}>Verify VIN and confirm pickup</Button>
      </form>}</Disclosure>}
    {awaiting && sale.refund_requested && <p className="flex items-center gap-1.5 text-sm text-warning"><Clock aria-hidden="true" className="h-4 w-4 shrink-0" />Cancellation awaiting manager approval.</p>}
    {awaiting && sale.refund_requested && user.role === "manager" && <form className="space-y-2" onSubmit={e => submit(e, "refund")}>
      {sale.trade_in_id && <label className="flex items-start gap-2 text-sm text-ink"><input type="checkbox" name="trade" required className="mt-0.5 h-5 w-5 accent-accent" /> I agree to the settlement and confirm return of trade-in #{sale.trade_in_id} to its owner.</label>}
      {sale.refund_if_approved != null && <p className="text-sm text-ink">
        Refund to the customer's demo wallet: <span className="ae-tabular font-semibold">{formatCurrency(sale.refund_if_approved)}</span> (80%).
        Cancellation fee kept by the showroom: <span className="ae-tabular font-semibold">{formatCurrency(sale.cancellation_fee)}</span> (20%).
      </p>}
      <Button type="submit" size="sm" variant="outline" loading={busy}>Approve 80% refund and release car</Button>
    </form>}
    {awaiting && sale.refund_requested && user.role === "manager" && <form className="space-y-2" onSubmit={e => submit(e, "decline")}>
      <FormField label="Reason for declining (shown to the customer)">
        <input className="input" name="reason" maxLength={300} placeholder="e.g. The car has already been prepared for handover" />
      </FormField>
      <Button type="submit" size="sm" variant="ghost" loading={busy}>Decline cancellation and keep the sale</Button>
    </form>}
    {hasModuleAccess(user, "enquiries", !sale.enquiry_id) && (sale.enquiry_id || canWrite) &&
      <Button size="sm" variant="ghost" disabled={busy} onClick={e => submit(e, "message")} icon={<MessageSquare aria-hidden="true" className="h-4 w-4" />}>Purchase messages</Button>}
    {error && <Alert tone="error">{error}</Alert>}
  </div>;
}

export default function SalesPage() {
  const [params] = useSearchParams();
  const receipt = params.get("receipt");
  const navigate = useNavigate();
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const { data: sales = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["sales", user?.user_id, statusFilter, receipt],
    queryFn: () => receipt ? salesApi.get(receipt).then(s => [s]) :
      salesApi.list({
        skip: 0,
        limit: ALL_ROWS,
        status: statusFilter || undefined,
      }),
  });

  const paged = pageSlice(sales, page, PAGE_SIZE);

  if (receipt && isError) return (
    <div className="max-w-4xl">
      <PageHeader eyebrow="Sales" title={`Sale #${receipt}`}
        back={<Link to="/sales" className="mb-2 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-ink-muted hover:text-ink">
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />Back to sales</Link>} />
      <ErrorState message={loadErrorText("this sale")} onRetry={() => refetch()} />
    </div>
  );

  return (
    <div>
      <PageHeader eyebrow="Sales" title="Sales and pickups" description="Vehicle sales records, payment checks and pickups"
        back={receipt ? <Link to="/sales" className="ae-link mb-2 inline-block text-sm font-semibold">View all sales</Link> : undefined}
        actions={<SlantButton onClick={() => navigate("/sales/new")}><Plus aria-hidden="true" className="h-4 w-4" />Record sale</SlantButton>} />

      {!receipt && (
        <FilterBar>
          <FilterSelect id="sales-status" label="Filter sales by status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s || "All statuses"}</option>)}
          </FilterSelect>
        </FilterBar>
      )}

      {isLoading ? <LoadingSpinner message="Loading sales…" rows={6} />
        : isError ? <ErrorState message={loadErrorText(receipt ? "this sale" : "sales")} onRetry={() => refetch()} />
          : sales.length === 0 ? <EmptyState {...emptyText("sales", { filter: Boolean(statusFilter) && !receipt, firstTime: { title: "No sales found", message: "Record your first sale to get started." } })} />
            : (
              <DataTable caption="Sales and pickups"
                columns={[...COLUMNS, { key: "pickup", label: "Pickup", wide: true, render: (sale) => <PickupCell sale={sale} user={user} refresh={refetch} /> },
                  // Phase 10 fixes: every sale opens its own view (the forms in the Pickup cell rule out whole-row clicks).
                  ...(receipt ? [] : [{ key: "view", label: <span className="sr-only">Open</span>, nowrap: true, render: (sale) => (
                    <Link to={`/sales?receipt=${sale.sale_id}`} aria-label={`View sale #${sale.sale_id}`}
                      className="inline-flex min-h-[44px] items-center gap-0.5 text-sm font-semibold text-ink-muted hover:text-accent">View<ChevronRight aria-hidden="true" className="h-4 w-4" /></Link>) }])]}
                rows={paged.rows} rowKey={(s) => s.sale_id}
                footer={!receipt && <ListFooter page={paged.page} pageSize={PAGE_SIZE} total={paged.total} noun="sales" onPage={setPage} />} />
            )}
    </div>
  );
}
