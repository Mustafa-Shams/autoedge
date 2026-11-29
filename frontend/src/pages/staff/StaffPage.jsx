import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Plus, Users, Wrench } from "lucide-react";
import { staffApi } from "../../api/staffApi";
import { apiError } from "../../utils/apiError";
import { STAFF_ROLES } from "../../utils/staffAccess";
import { loadErrorText } from "../../utils/listText";
import { Button, DataTable, SlantButton, Toast } from "../../ui/kit";
import PageHeader from "../../components/common/PageHeader";
import FilterBar from "../../components/common/FilterBar";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";

const PAGE_SIZE = 50;
const chip = (on) => `inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-ae-sm border px-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
  on ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:border-ink"}`;

/* Staff (Phase 9c): same tabs, paging, enquiry-access switch and links; kit table, chips and toast. */
export default function StaffPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const showTechnicians = params.get("tab") === "technicians";
  const [page, setPage] = useState(0);
  const listKey = ["staff-users", page];
  const [notice, setNotice] = useState(null);

  const users = useQuery({
    queryKey: listKey,
    queryFn: () => staffApi.list({ skip: page * PAGE_SIZE, limit: PAGE_SIZE + 1 }),
    enabled: !showTechnicians,
  });
  const technicians = useQuery({
    queryKey: ["technician-profiles"],
    queryFn: staffApi.technicians,
    enabled: showTechnicians,
  });

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  const toggle = useMutation({
    mutationFn: ({ id, value }) => staffApi.toggleEnquiries(id, value),
    onMutate: async ({ id, value }) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData(listKey);
      queryClient.setQueryData(listKey, (rows) =>
        rows?.map((user) => user.user_id === id ? { ...user, handles_enquiries: value } : user));
      return previous;
    },
    onSuccess: (user) => setNotice({ text: "Enquiry access updated for " + user.full_name + "." }),
    onError: (error, _, previous) => {
      queryClient.setQueryData(listKey, previous);
      setNotice({ error: true, text: apiError(error, "Could not update enquiry access.") });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["staff-users"] }),
  });

  const current = showTechnicians ? technicians : users;
  const rows = current.data ?? [];
  const shown = showTechnicians ? rows : rows.slice(0, PAGE_SIZE);
  const open = (user) => navigate((showTechnicians ? "/staff/technicians/" : "/staff/") + user.user_id);

  const columns = [
    { key: "full_name", label: "Name", primary: true, render: (user) => (
      <span className="block min-w-0">
        <span className="block font-semibold text-ink">{user.full_name}</span>
        <span className="block max-w-[14rem] truncate text-xs text-ink-muted" title={user.email || undefined}>{user.email || "—"}</span>
      </span>
    ) },
    { key: "role", label: showTechnicians ? "Specialty" : "Role", render: (user) => (showTechnicians ? user.specialty : STAFF_ROLES[user.role]) || "—" },
    { key: "is_active", label: "Status", render: (user) => <StatusBadge status={user.is_active ? "Active" : "Inactive"} /> },
    { key: "extra", label: showTechnicians ? "Bookable" : "Handles enquiries", nowrap: true, render: (user) => (
      showTechnicians ? (user.is_bookable && user.is_active ? "Yes" : "No") : (
        user.role === "manager" ? "Always" : ["sales_executive", "receptionist"].includes(user.role) ? (
          <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <button type="button" role="switch" aria-checked={user.handles_enquiries}
              aria-label={"Handles enquiries for " + user.full_name} disabled={toggle.isPending}
              onClick={() => toggle.mutate({ id: user.user_id, value: !user.handles_enquiries })}
              className={`inline-flex min-h-[36px] items-center gap-2 rounded-full border px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                user.handles_enquiries ? "border-success/40 bg-success/10 text-success" : "border-line bg-ink/[0.04] text-ink-muted"}`}>
              <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${user.handles_enquiries ? "bg-success" : "bg-ink/30"}`} />
              {user.handles_enquiries ? "On" : "Off"}
            </button>
          </span>
        ) : "Unavailable"
      )
    ) },
  ];

  return (
    <div>
      <PageHeader eyebrow="Administration" title="Staff management" description="Staff accounts, roles, module access and technician profiles"
        actions={<SlantButton as={Link} to="/staff/new"><Plus aria-hidden="true" className="h-4 w-4" />Add staff</SlantButton>} />

      <FilterBar>
        <div role="group" aria-label="Staff lists" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!showTechnicians} onClick={() => setParams({})} className={chip(!showTechnicians)}>
            <Users aria-hidden="true" className="h-4 w-4" />Staff users
          </button>
          <button type="button" aria-pressed={showTechnicians} onClick={() => setParams({ tab: "technicians" })} className={chip(showTechnicians)}>
            <Wrench aria-hidden="true" className="h-4 w-4" />Technicians
          </button>
        </div>
      </FilterBar>

      {current.isLoading ? <LoadingSpinner message="Loading staff…" rows={6} />
        : current.isError ? <ErrorState message={loadErrorText(showTechnicians ? "technicians" : "staff")} onRetry={() => current.refetch()} />
          : current.isSuccess && !rows.length ? <EmptyState title={`No ${showTechnicians ? "technicians" : "staff users"} yet`} message={showTechnicians ? "Technician profiles appear here." : "Add the first staff account."} />
            : rows.length > 0 && (
              <DataTable caption={showTechnicians ? "Technicians" : "Staff users"} columns={columns} rows={shown} rowKey={(u) => u.user_id} minTableWidth={640}
                onRowClick={open} rowLabel={(u) => `Open ${u.full_name}`}
                footer={!showTechnicians && (page > 0 || rows.length > PAGE_SIZE) && (
                  <nav aria-label="Staff pages" className="flex items-center justify-between gap-3">
                    <span className="ae-tabular text-sm text-ink-muted">Page {page + 1}</span>
                    <span className="flex gap-2">
                      <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)} icon={<ChevronLeft aria-hidden="true" className="h-4 w-4" />}>Previous</Button>
                      <Button variant="outline" size="sm" disabled={rows.length <= PAGE_SIZE} onClick={() => setPage(page + 1)} iconRight={<ChevronRight aria-hidden="true" className="h-4 w-4" />}>Next</Button>
                    </span>
                  </nav>
                )} />
            )}

      <Toast open={Boolean(notice)} tone={notice?.error ? "error" : "success"} onClose={() => setNotice(null)}>{notice?.text}</Toast>
    </div>
  );
}
