import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { commissionsApi } from "../../api/commissionsApi";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import PageHeader from "../../components/common/PageHeader";
import Panel from "../../components/common/Panel";
import TotalsList from "../../components/common/TotalsList";
import { Alert, Button, DataTable, Pagination } from "../../ui/kit";
import { useAuth } from "../../hooks/useAuth";
import { formatCurrency, formatDate } from "../../utils/formatters";
import { commissionTotals } from "../../utils/commissionTotals";

const PAGE_SIZE = 10;

/* Commissions (Phase 9b): same list, paging and manager Approve / Mark Paid; kit table and a totals block for the
 * commissions shown (worked out from the same list request; no new API call). */
export default function CommissionsPage() {
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);

  const { data: commissions = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["commissions", page],
    queryFn: () =>
      commissionsApi.list({ skip: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE }),
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, status }) => commissionsApi.update(id, { status }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["commissions"] }),
  });

  const totalPages = Math.max(1, Math.ceil(commissions.length / PAGE_SIZE));
  const totals = commissionTotals(commissions);
  const label = (row) => `${row.staff_name ?? `Staff #${row.staff_id}`}, ${row.vehicle_info ?? `Sale #${row.sale_id}`}`;

  const columns = [
    { key: "vehicle_info", label: "Commission", primary: true, render: (row) => (
      <span className="block min-w-0">
        <span className="block font-semibold text-ink">{row.vehicle_info ?? `Sale #${row.sale_id}`}</span>
        <span className="block text-xs text-ink-muted">{row.staff_name ?? `Staff #${row.staff_id}`}</span>
      </span>
    ) },
    { key: "earned_for", label: "Qualifying assistance", hideNarrow: true, render: (row) => row.earned_for || "—" },
    { key: "rate_percent", label: "Rate", align: "right", render: (row) => `${row.rate_percent}%` },
    { key: "commission_amt", label: "Amount", align: "right", nowrap: true, render: (row) => formatCurrency(row.commission_amt) },
    { key: "created_at", label: "Date", nowrap: true, render: (row) => <span className="ae-tabular">{formatDate(row.created_at)}</span> },
    { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
    { key: "actions", label: "Action", hidden: role !== "manager", render: (row) => (
      <span className="flex gap-2" onClick={(e) => e.stopPropagation()}>
        {row.status === "Pending" && (
          <Button size="sm" variant="outline" disabled={approveMutation.isPending} aria-label={`Approve commission for ${label(row)}`}
            onClick={() => approveMutation.mutate({ id: row.commission_id, status: "Approved" })}>Approve</Button>
        )}
        {row.status === "Approved" && (
          <Button size="sm" variant="outline" disabled={approveMutation.isPending} aria-label={`Mark commission paid for ${label(row)}`}
            onClick={() => approveMutation.mutate({ id: row.commission_id, status: "Paid" })}>Mark paid</Button>
        )}
        {!["Pending", "Approved"].includes(row.status) && <span className="text-ink-muted">—</span>}
      </span>
    ) },
  ];

  return (
    <div>
      <PageHeader eyebrow="Sales" title="Commissions" description={role === "manager" ? "All staff commissions" : "Your commissions"} />

      {approveMutation.isError && <Alert tone="error" className="mb-4">{approveMutation.error?.response?.data?.detail ?? "The commission could not be updated."}</Alert>}

      {isLoading ? <LoadingSpinner message="Loading commissions…" rows={6} />
        : isError ? <ErrorState message="Commissions could not load." onRetry={() => refetch()} />
          : commissions.length === 0 ? <EmptyState title="No commissions yet" message="Commissions are auto-created when a completed sale is recorded." />
            : (
              <div className="space-y-6">
                <DataTable caption="Commissions" columns={columns} rows={commissions} rowKey={(c) => c.commission_id} minTableWidth={700}
                  footer={totalPages > 1 ? <Pagination page={page} pages={totalPages} onChange={setPage} /> : undefined} />
                <Panel title="Totals" className="max-w-xl">
                  <p className="mb-3 text-sm text-ink-muted">For the {commissions.length} commission{commissions.length === 1 ? "" : "s"} on this page.</p>
                  <TotalsList rows={[
                    { label: "Pending", amount: totals.Pending },
                    { label: "Approved", amount: totals.Approved },
                    { label: "Paid", amount: totals.Paid },
                  ]} total={{ label: "Total", amount: totals.total }} />
                </Panel>
              </div>
            )}
    </div>
  );
}
