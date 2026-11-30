import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Eye, EyeOff, ChevronLeft, ChevronRight } from "lucide-react";
import { vehiclesApi } from "../../api/vehiclesApi";
import { useDebounce } from "../../hooks/useDebounce";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import PageHeader from "../../components/common/PageHeader";
import FilterBar, { FilterSelect, SearchField } from "../../components/common/FilterBar";
import { Badge, DataTable, IconButton, SlantButton, Toast, pageWindow, rangeText } from "../../ui/kit";
import { hasModuleAccess } from "../../utils/staffAccess";
import { useAuth } from "../../hooks/useAuth";
import { formatCurrency } from "../../utils/formatters";

const PAGE_SIZE_OPTIONS = [10, 25, 50];
const STATUS_OPTIONS = ["", "Available", "Reserved", "Sold"];
// Every sort the API supports stays reachable after merging make/model/year/colour/condition into one cell.
const SORT_OPTIONS = [
  ["vehicle_id", "Date added"], ["make", "Make"], ["model", "Model"], ["year", "Year"], ["color", "Colour"],
  ["condition_type", "Condition"], ["price", "Price"], ["stock_quantity", "Stock"], ["status", "Status"],
];

export default function VehiclesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sort, setSort] = useState({ key: "vehicle_id", direction: "asc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Debounce search so we don't fire on every keystroke
  const debouncedSearch = useDebounce(search, 400);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["vehicles", debouncedSearch, statusFilter, page, pageSize, sort],
    queryFn: () =>
      vehiclesApi.list({
        skip: (page - 1) * pageSize,
        limit: pageSize,
        status: statusFilter || undefined,
        search: debouncedSearch.trim() || undefined,
        sort: sort.key,
        direction: sort.direction,
      }),
  });

  const vehicles = data?.items ?? (Array.isArray(data) ? data : []);
  const totalVehicles = data?.total ?? vehicles.length;
  const totalPages = Math.max(1, Math.ceil(totalVehicles / pageSize));

  const canEdit = hasModuleAccess(user, "vehicles", true);
  const canAdd = canEdit;

  // Published toggle mutation
  const [toast, setToast] = useState(null);
  const togglePublishMutation = useMutation({
    mutationFn: ({ vehicleId, is_published }) =>
      vehiclesApi.update(vehicleId, { is_published }),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      setToast({ tone: "success", text: vars.is_published ? "The vehicle is now live on the storefront." : "The vehicle is now hidden from the storefront." });
    },
    onError: () => setToast({ tone: "error", text: "The storefront visibility could not be changed. Try again." }),
  });

  function handleTogglePublish(e, vehicle) {
    e.stopPropagation(); // Don't navigate to detail
    togglePublishMutation.mutate({
      vehicleId: vehicle.vehicle_id,
      is_published: !vehicle.is_published,
    });
  }

  const vehicleName = (v) => `${v.year} ${v.make} ${v.model}`;
  const columns = [
    { key: "make", label: "Vehicle", sortable: true, primary: true,
      render: (v) => (
        <span className="block min-w-0">
          <span className="block font-semibold text-ink">{v.make} {v.model}</span>
          <span className="ae-tabular block text-xs font-normal text-ink-muted">
            {[v.year, v.color, v.condition_type].filter(Boolean).join(" · ") || "—"}
          </span>
        </span>
      ) },
    { key: "price", label: "Price", sortable: true, align: "right", nowrap: true, render: (v) => formatCurrency(v.price) },
    { key: "stock_quantity", label: "Stock", sortable: true, align: "right", width: 80,
      render: (v) => (
        <span className={v.stock_quantity === 0 ? "font-semibold text-danger" : v.stock_quantity <= 3 ? "font-semibold text-warning" : "font-semibold text-ink"}>
          {v.stock_quantity}{v.stock_quantity === 0 && <span className="sr-only"> (out of stock)</span>}
        </span>
      ) },
    { key: "status", label: "Status", sortable: true,
      render: (v) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={v.status} />
          {v.active_reservation_count > 0 && <Badge tone="warning" icon={false}>Reserved: {v.active_reservation_count}</Badge>}
        </div>
      ) },
    { key: "is_published", label: "Storefront", sortable: true, hidden: !canEdit, width: 120,
      render: (v) => (
        <button type="button" onClick={(e) => handleTogglePublish(e, v)} aria-pressed={Boolean(v.is_published)}
          aria-label={`${v.is_published ? "Live" : "Hidden"}: ${v.is_published ? "hide" : "publish"} ${vehicleName(v)} ${v.is_published ? "from" : "on"} the storefront`}
          title={v.is_published ? "Click to unpublish" : "Click to publish"}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-ae-sm border px-2.5 min-[880px]:min-h-[32px] text-xs font-semibold transition-colors ${
            v.is_published ? "border-success/30 bg-success/10 text-success hover:bg-success/15" : "border-line bg-ink/[0.04] text-ink-muted hover:border-ink"}`}>
          {v.is_published ? <><Eye aria-hidden="true" className="h-3.5 w-3.5" /> Live</> : <><EyeOff aria-hidden="true" className="h-3.5 w-3.5" /> Hidden</>}
        </button>
      ) },
  ];

  return (
    <div>
      <PageHeader eyebrow="Inventory" title="Vehicle inventory" description="Manage all vehicles in the showroom"
        actions={canAdd && (
          <SlantButton onClick={() => navigate("/vehicles/new")}><Plus aria-hidden="true" className="h-4 w-4" />Add Vehicle</SlantButton>
        )} />

      <FilterBar>
        <SearchField id="vehicle-search" label="Search vehicles" placeholder="Search make, model, year, colour or VIN"
          value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="max-w-md" />
        <FilterSelect id="vehicle-status" label="Filter by status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s || "All statuses"}</option>)}
        </FilterSelect>
        <FilterSelect id="vehicle-sort" label="Sort by" value={sort.key} onChange={(e) => { setSort({ key: e.target.value, direction: sort.direction }); setPage(1); }}>
          {SORT_OPTIONS.map(([key, label]) => <option key={key} value={key}>Sort: {label}</option>)}
        </FilterSelect>
        <FilterSelect id="vehicle-direction" label="Order" value={sort.direction} onChange={(e) => { setSort({ key: sort.key, direction: e.target.value }); setPage(1); }}>
          <option value="asc">Ascending ↑</option>
          <option value="desc">Descending ↓</option>
        </FilterSelect>
      </FilterBar>

      {isLoading ? (
        <LoadingSpinner message="Loading vehicles…" rows={6} />
      ) : isError ? (
        <ErrorState message="The vehicle list could not load." onRetry={() => refetch()} />
      ) : vehicles.length === 0 ? (
        <EmptyState title="No vehicles found" message="Try adjusting your filters or add a new vehicle."
          action={canAdd && !search && !statusFilter ? <SlantButton onClick={() => navigate("/vehicles/new")}>Add Vehicle</SlantButton> : undefined} />
      ) : (
        <DataTable caption="Vehicle inventory" columns={columns} rows={vehicles} rowKey={(v) => v.vehicle_id}
          sort={sort} onSort={(next) => { setSort(next); setPage(1); }}
          onRowClick={(v) => navigate(`/vehicles/${v.vehicle_id}`)} rowLabel={(v) => `Open ${vehicleName(v)}`}
          footer={(
            <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
              <div className="flex flex-wrap items-center gap-4">
                <span className="ae-tabular text-sm text-ink-muted" aria-live="polite">{rangeText(page, pageSize, totalVehicles, "vehicles")}</span>
                <div className="flex items-center gap-2">
                  <label className="text-sm text-ink-muted" htmlFor="page-size">Per page</label>
                  <select id="page-size" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                    className="input min-h-[44px] w-auto py-1 pr-8 min-[880px]:min-h-[36px]">
                    {PAGE_SIZE_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
              </div>
              {totalPages > 1 && (
                <nav aria-label="Pages" className="flex items-center gap-1">
                  <IconButton label="Previous page" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}><ChevronLeft className="h-4 w-4" /></IconButton>
                  {pageWindow(page, totalPages).map((pn) => (
                    <button key={pn} type="button" onClick={() => setPage(pn)} aria-current={pn === page ? "page" : undefined}
                      aria-label={`Page ${pn}`}
                      className={`ae-tabular inline-flex h-11 min-w-[2.75rem] items-center justify-center rounded-ae-sm text-sm font-semibold transition-colors ${
                        pn === page ? "bg-ink text-white" : "text-ink hover:bg-ink/[0.05]"}`}>{pn}</button>
                  ))}
                  <IconButton label="Next page" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}><ChevronRight className="h-4 w-4" /></IconButton>
                </nav>
              )}
            </div>
          )} />
      )}

      <Toast open={Boolean(toast)} tone={toast?.tone} onClose={() => setToast(null)}>{toast?.text}</Toast>
    </div>
  );
}
