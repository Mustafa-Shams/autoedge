import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { customersApi } from "../../api/customersApi";
import { useDebounce } from "../../hooks/useDebounce";
import { DataTable, Pagination, SlantButton } from "../../ui/kit";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import PageHeader from "../../components/common/PageHeader";
import FilterBar, { SearchField } from "../../components/common/FilterBar";
import { formatDate } from "../../utils/formatters";
import { emptyText, loadErrorText } from "../../utils/listText";

const PAGE_SIZE = 10;

const COLUMNS = [
  { key: "full_name", label: "Customer", primary: true, render: (c) => (
    <span className="block min-w-0"><span className="block font-semibold text-ink">{c.full_name}</span>
      <span className="block max-w-[14rem] truncate text-xs text-ink-muted" title={c.email || undefined}>{c.email ?? "—"}</span></span>
  ) },
  { key: "phone", label: "Phone", nowrap: true, render: (c) => <span className="ae-tabular">{c.phone || "—"}</span> },
  { key: "address", label: "Address", hideNarrow: true, render: (c) => c.address || "—" },
  { key: "created_at", label: "Added", nowrap: true, render: (c) => <span className="ae-tabular">{formatDate(c.created_at)}</span> },
];

/* Customers (Phase 9b): same search, paging and links; kit table with a card list on narrow screens. */
export default function CustomersPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 400);

  const { data: customers = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["customers", debouncedSearch, page],
    queryFn: () =>
      customersApi.list({
        skip: (page - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
        search: debouncedSearch || undefined,
      }),
  });

  const totalPages = Math.max(1, Math.ceil(customers.length / PAGE_SIZE));

  return (
    <div>
      <PageHeader eyebrow="Customers" title="Customers" description="Manage customer records"
        actions={<SlantButton onClick={() => navigate("/customers/new")}><Plus aria-hidden="true" className="h-4 w-4" />Add customer</SlantButton>} />

      <FilterBar>
        <SearchField id="customer-search" label="Search customers" placeholder="Search by name, phone, email"
          value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="max-w-md" />
      </FilterBar>

      {isLoading ? <LoadingSpinner message="Loading customers…" rows={6} />
        : isError ? <ErrorState message={loadErrorText("customers")} onRetry={() => refetch()} />
          : customers.length === 0 ? <EmptyState {...emptyText("customers", { search: Boolean(search.trim()), firstTime: { title: "No customers found", message: "Add your first customer to get started." } })} />
            : (
              <DataTable caption="Customers" columns={COLUMNS} rows={customers} rowKey={(c) => c.customer_id} minTableWidth={640}
                onRowClick={(row) => navigate(`/customers/${row.customer_id}/edit`)} rowLabel={(row) => `Open ${row.full_name}`}
                footer={totalPages > 1 ? <Pagination page={page} pages={totalPages} onChange={setPage} /> : undefined} />
            )}
    </div>
  );
}
