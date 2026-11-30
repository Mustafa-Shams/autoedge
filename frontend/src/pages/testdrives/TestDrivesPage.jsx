import { useAuth } from "../../hooks/useAuth";
import { hasModuleAccess } from "../../utils/staffAccess";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Globe, Monitor, Check, X, Clock } from "lucide-react";
import { testDrivesApi } from "../../api/testDrivesApi";
import { Alert, Badge, Button, DataTable, Modal, SlantButton, pageSlice } from "../../ui/kit";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import PageHeader from "../../components/common/PageHeader";
import FilterBar, { FilterSelect } from "../../components/common/FilterBar";
import FormField from "../../components/common/FormField";
import { formatDate, formatTime } from "../../utils/formatters";
import { testDriveCountdown } from "../../utils/countdowns";
import { emptyText, loadErrorText } from "../../utils/listText";
import ListFooter from "../../components/common/ListFooter";

const PAGE_SIZE = 10;
const ALL_ROWS = 1000; // the endpoint has no total: fetch the list once and page it in the browser
const STATUS_OPTIONS = ["", "Requested", "Scheduled", "Completed", "Cancelled", "No-Show", "Expired"];
const LEAD_OPTIONS = ["", "New", "Interested", "Hot", "Converted", "Lost"];

/* Test drives (Phase 9b): same filters, requests, confirm/decline and countdown wording; kit table and dialog. */
export default function TestDrivesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canWrite = hasModuleAccess(user, "test_drives", true);
  const [params] = useSearchParams();
  const record = params.get("id");
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [leadFilter, setLeadFilter] = useState("");
  const [page, setPage] = useState(1);
  const [declineId, setDeclineId] = useState(null);
  const [declineReason, setDeclineReason] = useState("");

  const { data: testDrives = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["test-drives", record, statusFilter, leadFilter],
    queryFn: () => record ? testDrivesApi.get(record).then(row => [row]) :
      testDrivesApi.list({
        skip: 0,
        limit: ALL_ROWS,
        status: statusFilter || undefined,
        lead_status: leadFilter || undefined,
      }),
  });

  const confirmMutation = useMutation({
    mutationFn: (id) => testDrivesApi.confirm(id, {}),
    onSuccess: () => queryClient.invalidateQueries(["test-drives"]),
  });

  const declineMutation = useMutation({
    mutationFn: ({ id, reason }) => testDrivesApi.decline(id, { reason }),
    onSuccess: () => {
      queryClient.invalidateQueries(["test-drives"]);
      setDeclineId(null);
      setDeclineReason("");
    },
  });

  function handleDeclineSubmit(id) {
    if (declineReason.trim()) {
      declineMutation.mutate({ id, reason: declineReason.trim() });
    }
  }

  const paged = pageSlice(testDrives, page, PAGE_SIZE);
  const pending = testDrives.filter((td) => td.status === "Requested").length;
  const nameOf = (row) => `${row.customer_name ?? `Customer #${row.customer_id}`}, ${row.vehicle_info ?? `Vehicle #${row.vehicle_id}`}`;

  const columns = [
    { key: "customer_name", label: "Customer", primary: true, render: (row) => (
      <span className="block min-w-0">
        <span className="block font-semibold text-ink">{row.customer_name ?? `Customer #${row.customer_id}`}</span>
        <span className="block text-xs text-ink-muted">{row.vehicle_info ?? `Vehicle #${row.vehicle_id}`}</span>
      </span>
    ) },
    { key: "source", label: "Source", hideNarrow: true, render: (row) => row.source === "Online"
      ? <Badge tone="info" icon={false}><Globe aria-hidden="true" className="h-3 w-3" />Online</Badge>
      : <Badge tone="neutral" icon={false}><Monitor aria-hidden="true" className="h-3 w-3" />Staff</Badge> },
    { key: "assigned_staff_name", label: "Assigned to", hideNarrow: true,
      render: (row) => row.assigned_staff_name ?? <span className="text-ink-muted">Unassigned</span> },
    { key: "scheduled_date", label: "When", nowrap: true, render: (row) => (
      <span className="ae-tabular block">{formatDate(row.scheduled_date)}
        <span className="block text-xs text-ink-muted">{row.scheduled_time ? formatTime(row.scheduled_time) : "—"}</span></span>
    ) },
    { key: "status", label: "Status", render: (row) => {
      const left = row.status === "Requested" && row.expires_at ? testDriveCountdown(row.expires_at) : null;
      return (
        <span className="flex flex-col items-start gap-1">
          <StatusBadge status={row.status} />
          {left && <span className="ae-tabular inline-flex items-center gap-1 text-xs font-semibold text-warning"><Clock aria-hidden="true" className="h-3.5 w-3.5" />{left}</span>}
        </span>
      );
    } },
    { key: "lead_status", label: "Lead", render: (row) => <StatusBadge status={row.lead_status} /> },
    { key: "actions", label: "Actions", hidden: !canWrite, render: (row) => {
      if (!canWrite || row.status !== "Requested") return <span className="text-ink-muted">—</span>;
      return (
        <span className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          <Button size="sm" variant="outline" onClick={() => confirmMutation.mutate(row.test_drive_id)} disabled={confirmMutation.isPending}
            aria-label={`Confirm test drive for ${nameOf(row)}`} icon={<Check aria-hidden="true" className="h-4 w-4" />}>Confirm
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setDeclineId(row.test_drive_id)} disabled={declineMutation.isPending}
            aria-label={`Decline test drive for ${nameOf(row)}`} icon={<X aria-hidden="true" className="h-4 w-4" />}>Decline
          </Button>
        </span>
      );
    } },
  ];

  return (
    <div>
      <PageHeader eyebrow="Sales" title="Test drives" description="Manage test drive bookings and online requests"
        back={record ? <Link className="ae-link mb-2 inline-block text-sm font-semibold" to="/test-drives">View all records</Link> : undefined}
        actions={canWrite && <SlantButton onClick={() => navigate("/test-drives/new")}><Plus aria-hidden="true" className="h-4 w-4" />Book test drive</SlantButton>} />

      {!record && (
        <FilterBar>
          <FilterSelect id="td-status" label="Filter by status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s || "All statuses"}</option>)}
          </FilterSelect>
          <FilterSelect id="td-lead" label="Filter by lead" value={leadFilter} onChange={(e) => { setLeadFilter(e.target.value); setPage(1); }}>
            {LEAD_OPTIONS.map((s) => <option key={s} value={s}>{s || "All leads"}</option>)}
          </FilterSelect>
          {pending > 0 && !statusFilter && (
            <Button variant="outline" size="sm" onClick={() => setStatusFilter("Requested")} icon={<Clock aria-hidden="true" className="h-4 w-4 text-warning" />}>{pending} pending request(s)
            </Button>
          )}
        </FilterBar>
      )}

      {confirmMutation.isError && <Alert tone="error" className="mb-4">{confirmMutation.error?.response?.data?.detail ?? "The test drive could not be confirmed."}</Alert>}

      {isLoading ? <LoadingSpinner message="Loading test drives…" rows={6} />
        : isError ? <ErrorState message={loadErrorText(record ? "this test drive" : "test drives")} onRetry={() => refetch()} />
          : testDrives.length === 0 ? <EmptyState {...emptyText("test drives", { filter: Boolean(statusFilter || leadFilter), firstTime: { title: "No test drives found", message: "Book a test drive to get started." } })} />
            : (
              <DataTable caption="Test drives" columns={columns}
                rows={paged.rows} rowKey={(t) => t.test_drive_id}
                onRowClick={(row) => navigate(canWrite ? `/test-drives/${row.test_drive_id}/edit` : `/test-drives?id=${row.test_drive_id}`)}
                rowLabel={(row) => `Open test drive for ${nameOf(row)}`}
                footer={<ListFooter page={paged.page} pageSize={PAGE_SIZE} total={paged.total} noun="test drives" onPage={setPage} />} />
            )}

      <Modal open={Boolean(declineId)} onClose={() => { setDeclineId(null); setDeclineReason(""); }} title="Decline test drive" size="sm"
        description="Please provide a reason for declining this test drive request." dismissible={!declineMutation.isPending}
        onSubmit={(e) => { e.preventDefault(); handleDeclineSubmit(declineId); }}
        footer={(
          <>
            <SlantButton type="button" variant="outline" arrow={false} onClick={() => { setDeclineId(null); setDeclineReason(""); }}>Cancel</SlantButton>
            <SlantButton type="submit" disabled={!declineReason.trim()} loading={declineMutation.isPending} loadingLabel="Declining…">Decline</SlantButton>
          </>
        )}>
        <FormField label="Reason" required>
          <textarea value={declineReason} onChange={(e) => setDeclineReason(e.target.value)} rows={3} required autoFocus
            placeholder="e.g. The car is booked for servicing that day" className="input resize-none" />
        </FormField>
        {declineMutation.isError && (
          <Alert tone="error" className="mt-3">{declineMutation.error?.response?.data?.detail ?? "Failed to decline."}</Alert>
        )}
      </Modal>
    </div>
  );
}
