import { useAuth } from "../../hooks/useAuth";
import { hasModuleAccess } from "../../utils/staffAccess";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { serviceApi } from "../../api/serviceApi";
import { DataTable, SlantButton, pageSlice } from "../../ui/kit";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import PageHeader from "../../components/common/PageHeader";
import FilterBar, { FilterSelect } from "../../components/common/FilterBar";
import { formatCurrency, formatDate } from "../../utils/formatters";
import { emptyText, loadErrorText } from "../../utils/listText";
import ListFooter from "../../components/common/ListFooter";

const PAGE_SIZE = 10;
const ALL_ROWS = 1000; // the endpoint has no total: fetch the list once and page it in the browser
const STATUS_OPTIONS = ["", "Pending", "In Progress", "Completed", "Cancelled"];
const money = (v) => (v ? formatCurrency(v) : "—");

const COLUMNS = [
  { key: "job_type", label: "Job", primary: true, render: (row) => (
    <span className="block min-w-0">
      <span className="block font-semibold text-ink">{row.job_type || "—"}</span>
      <span className="block text-xs text-ink-muted">{row.vehicle_info ?? `Vehicle #${row.vehicle_id}`}</span>
    </span>
  ) },
  { key: "customer_name", label: "Customer", hideNarrow: true, render: (row) => row.customer_name ?? `Customer #${row.customer_id}` },
  { key: "technician_name", label: "Technician", render: (row) => row.technician_name ?? <span className="text-ink-muted">Unassigned</span> },
  { key: "job_date", label: "Date", nowrap: true, render: (row) => <span className="ae-tabular">{formatDate(row.job_date)}</span> },
  { key: "estimated_cost", label: "Est. cost", align: "right", nowrap: true, hideNarrow: true, render: (row) => money(row.estimated_cost) },
  { key: "final_cost", label: "Final cost", align: "right", nowrap: true, render: (row) => money(row.final_cost) },
  { key: "status", label: "Status", render: (row) => <StatusBadge status={row.status} /> },
];

/* Workshop jobs (Phase 9c): same list, filter, links and role rules (technicians see their own jobs from the API);
 * kit table with a card list on narrow screens. */
export default function ServicePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canWrite = hasModuleAccess(user, "service", true);
  const [params] = useSearchParams();
  const record = params.get("id");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const { data: jobs = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["service-jobs", record, statusFilter],
    queryFn: () => record ? serviceApi.get(record).then(row => [row]) :
      serviceApi.list({
        skip: 0,
        limit: ALL_ROWS,
        status: statusFilter || undefined,
      }),
  });

  const paged = pageSlice(jobs, page, PAGE_SIZE);

  return (
    <div>
      <PageHeader eyebrow="Service" title="Workshop jobs"
        description={user?.role === "technician" ? "Your assigned workshop jobs" : "Manage vehicle service and maintenance"}
        back={record ? <Link className="ae-link mb-2 inline-block text-sm font-semibold" to="/service">View all records</Link> : undefined}
        actions={canWrite && <SlantButton onClick={() => navigate("/service/new")}><Plus aria-hidden="true" className="h-4 w-4" />Create service job</SlantButton>} />

      {!record && (
        <FilterBar>
          <FilterSelect id="job-status" label="Filter by status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s || "All statuses"}</option>)}
          </FilterSelect>
        </FilterBar>
      )}

      {isLoading ? <LoadingSpinner message="Loading workshop jobs…" rows={6} />
        : isError ? <ErrorState message={loadErrorText(record ? "this workshop job" : "workshop jobs")} onRetry={() => refetch()} />
          : jobs.length === 0 ? <EmptyState {...emptyText("workshop jobs", { filter: Boolean(statusFilter), firstTime: { title: "No workshop jobs yet", message: canWrite ? "Create your first service job." : "Jobs assigned to you appear here." } })} />
            : (
              <DataTable caption="Workshop jobs" columns={COLUMNS} rows={paged.rows} rowKey={(j) => j.job_id}
                onRowClick={(row) => navigate((canWrite && user.role !== "receptionist") ? `/service/${row.job_id}/edit` : `/service?id=${row.job_id}`)}
                rowLabel={(row) => `Open workshop job ${row.job_type} for ${row.vehicle_info ?? `vehicle #${row.vehicle_id}`}`}
                footer={!record && <ListFooter page={paged.page} pageSize={PAGE_SIZE} total={paged.total} noun="workshop jobs" onPage={setPage} />} />
            )}
    </div>
  );
}
