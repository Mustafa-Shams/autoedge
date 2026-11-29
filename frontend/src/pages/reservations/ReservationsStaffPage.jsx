import { useSearchParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { XCircle } from "lucide-react";
import reservationsApi from "../../api/reservationsApi";
import { useAuth } from "../../hooks/useAuth";
import { formatCurrencyOrDash as formatCurrency, formatDate, formatDateTime } from "../../utils/formatters";
import { reservationExpiryLabel as expiryLabel } from "../../utils/countdowns";
import { Button, DataTable, Modal, Pagination, SlantButton, Toast, rangeText } from "../../ui/kit";
import StatusBadge from "../../components/common/StatusBadge";
import PageHeader from "../../components/common/PageHeader";
import FilterBar, { FilterSelect, SearchField } from "../../components/common/FilterBar";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import DetailList from "../../components/common/DetailList";
import { emptyText, loadErrorText } from "../../utils/listText";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "Active", label: "Active" },
  { value: "Completed", label: "Completed" },
  { value: "Cancelled", label: "Cancelled" },
  { value: "Expired", label: "Expired" },
];

const vehicleOf = (r) => [r.vehicle_year, r.vehicle_make, r.vehicle_model].filter(Boolean).join(" ") || "Unknown";

/* Reservations (Phase 9b): same list, filters, client search, 60 s refresh, details and manager cancel + refund.
 * The result message that was a browser alert() is now a kit Toast with the same text. */
export default function ReservationsStaffPage() {
  const { role } = useAuth();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [toast, setToast] = useState(null);

  const [selectedReservation, setSelectedReservation] = useState(null);
  const [params] = useSearchParams();
  const recordId = params.get("id");
  const record = useQuery({queryKey: ["reservation-detail", recordId], enabled: Boolean(recordId),
    queryFn: () => reservationsApi.getById(recordId).then(r => r.data)});
  useEffect(() => { if (record.data) setSelectedReservation(record.data); }, [record.data]);

  const [cancelTarget, setCancelTarget] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["staff-reservations", statusFilter, page, pageSize],
    queryFn: () =>
      reservationsApi.getAll({
        status_filter: statusFilter || undefined,
        page,
        page_size: pageSize,
      }),
    refetchInterval: 60_000,
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => reservationsApi.cancel(id),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["staff-reservations"] });
      setCancelTarget(null);
      setSelectedReservation(null);
      setToast({ tone: "success", text: response.data.message || "Reservation cancelled successfully." });
    },
    onError: (err) => {
      setCancelTarget(null);
      setToast({ tone: "error", text: err.response?.data?.detail || "Failed to cancel reservation." });
    },
  });

  const reservations = data?.data?.items ?? [];
  const total = data?.data?.total ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  const filtered = searchQuery
    ? reservations.filter((r) => {
        const q = searchQuery.toLowerCase();
        const customerName = (r.customer_name || "").toLowerCase();
        const vehicleLabel =
          `${r.vehicle_year || ""} ${r.vehicle_make || ""} ${r.vehicle_model || ""}`.toLowerCase();
        return customerName.includes(q) || vehicleLabel.includes(q);
      })
    : reservations;

  const canCancel = (r) => role === "manager" && r.status === "Active";
  const columns = [
    { key: "customer_name", label: "Reservation", primary: true, render: (r) => (
      <span className="block min-w-0">
        <span className="block font-semibold text-ink">{r.customer_name || "Unknown"}</span>
        <span className="block max-w-[9rem] truncate text-xs text-ink-muted" title={r.customer_email || undefined}>{r.customer_email || "—"}</span>
        <span className="ae-tabular block text-xs text-ink-muted">#{r.reservation_id}</span>
      </span>
    ) },
    { key: "vehicle", label: "Vehicle", render: (r) => (
      <span className="block"><span className="block whitespace-nowrap">{vehicleOf(r)}</span>
        {r.vehicle_price != null && <span className="ae-tabular block text-xs text-ink-muted">{formatCurrency(r.vehicle_price)}</span>}</span>
    ) },
    { key: "deposit_amount", label: "Deposit", align: "right", nowrap: true, render: (r) => formatCurrency(r.deposit_amount) },
    { key: "reserved_at", label: "Reserved", nowrap: true, hideNarrow: true, render: (r) => <span className="ae-tabular">{formatDate(r.reserved_at)}</span> },
    { key: "expires_at", label: "Expires", nowrap: true, render: (r) => {
      const deadline = expiryLabel(r.expires_at, r.status);
      return <span className="ae-tabular block">{formatDate(r.expires_at)}{deadline && <span className="block text-xs text-ink-muted">{deadline}</span>}</span>;
    } },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "actions", label: "Actions", hidden: role !== "manager", render: (r) => canCancel(r) ? (
      <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        <Button size="sm" variant="ghost" className="!px-2" onClick={() => setCancelTarget(r)} aria-label={`Cancel reservation #${r.reservation_id}`} icon={<XCircle aria-hidden="true" className="h-4 w-4" />}>Cancel
        </Button>
      </span>
    ) : <span className="text-ink-muted">—</span> },
  ];

  const sel = selectedReservation;
  return (
    <div>
      <PageHeader eyebrow="Sales" title="Reservations" description="Manage customer vehicle reservations"
        actions={!isLoading && !isError && <span className="ae-tabular text-sm text-ink-muted">{total} total reservation{total !== 1 ? "s" : ""}</span>} />

      <FilterBar>
        <SearchField id="reservation-search" label="Search reservations" placeholder="Search by customer or vehicle"
          value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="max-w-md" />
        <FilterSelect id="reservation-status" label="Filter by status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          {STATUS_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </FilterSelect>
      </FilterBar>

      {isLoading ? <LoadingSpinner message="Loading reservations…" rows={6} />
        : isError ? <ErrorState message={loadErrorText("reservations")} onRetry={() => refetch()} />
          : filtered.length === 0 ? <EmptyState {...emptyText("reservations", { search: Boolean(searchQuery), filter: Boolean(statusFilter), firstTime: { title: "No reservations found", message: "Reservations from the storefront appear here." } })} />
            : (
              <DataTable caption="Reservations" columns={columns} rows={filtered} rowKey={(r) => r.reservation_id} minTableWidth={760}
                onRowClick={(r) => setSelectedReservation(r)} rowLabel={(r) => `View reservation #${r.reservation_id} for ${r.customer_name || "Unknown"}`}
                footer={totalPages > 1 && (
                  <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                    <span className="ae-tabular text-sm text-ink-muted">{rangeText(page, pageSize, total, "reservations")}</span>
                    <Pagination page={page} pages={totalPages} onChange={setPage} />
                  </div>
                )} />
            )}

      <Modal open={Boolean(sel)} onClose={() => setSelectedReservation(null)} size="md"
        eyebrow="Reservation" title={sel ? `Reservation #${sel.reservation_id}` : ""}
        footer={sel && canCancel(sel) ? (
          <>
            <SlantButton variant="outline" arrow={false} onClick={() => setSelectedReservation(null)}>Close</SlantButton>
            <SlantButton onClick={() => setCancelTarget(sel)}>Cancel reservation &amp; refund</SlantButton>
          </>
        ) : undefined}>
        {sel && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={sel.status} />
              {["Active", "Expired"].includes(sel.status) && (
                <span className={`text-sm ${sel.status === "Expired" ? "text-danger" : "text-ink-muted"}`}>{expiryLabel(sel.expires_at, sel.status) || ""}</span>
              )}
            </div>
            <section aria-label="Customer">
              <p className="ae-label mb-1 text-ink-muted">Customer</p>
              <DetailList className="!grid-cols-1" items={[
                { label: "Name", value: sel.customer_name || "Unknown" },
                { label: "Email", value: sel.customer_email },
                { label: "Phone", value: sel.customer_phone },
              ]} />
            </section>
            <section aria-label="Vehicle and money">
              <p className="ae-label mb-1 text-ink-muted">Vehicle and deposit</p>
              <DetailList className="!grid-cols-1" items={[
                { label: "Vehicle", value: vehicleOf(sel) },
                { label: "Vehicle price", value: sel.vehicle_price != null ? formatCurrency(sel.vehicle_price) : null, tabular: true },
                { label: "Deposit", value: formatCurrency(sel.deposit_amount), tabular: true },
                { label: "Hold period", value: sel.hold_days != null ? `${sel.hold_days} days` : null },
              ]} />
            </section>
            <section aria-label="Timeline">
              <p className="ae-label mb-1 text-ink-muted">Timeline</p>
              <DetailList className="!grid-cols-1" items={[
                { label: "Reserved", value: formatDateTime(sel.reserved_at), tabular: true },
                { label: "Expires", value: formatDateTime(sel.expires_at), tabular: true },
                ...(sel.closed_at ? [{ label: "Closed", value: formatDateTime(sel.closed_at), tabular: true }] : []),
              ]} />
            </section>
            {sel.notes && (
              <section aria-label="Notes">
                <p className="ae-label mb-1 text-ink-muted">Notes</p>
                <p className="whitespace-pre-line text-sm text-ink">{sel.notes}</p>
              </section>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog isOpen={Boolean(cancelTarget)} danger isLoading={cancelMutation.isPending}
        title="Cancel reservation?"
        message={cancelTarget ? `Are you sure you want to cancel reservation #${cancelTarget.reservation_id} for ${cancelTarget.customer_name}? A refund (minus cancellation fee) will be credited to the customer's bank account.` : ""}
        cancelLabel="Keep active" confirmLabel="Cancel & refund"
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => cancelMutation.mutate(cancelTarget.reservation_id)} />

      <Toast open={Boolean(toast)} tone={toast?.tone} onClose={() => setToast(null)}>{toast?.text}</Toast>
    </div>
  );
}
