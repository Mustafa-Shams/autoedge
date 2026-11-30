import { useQuery } from "@tanstack/react-query";
import {
  Car, CheckCircle, TrendingUp, Wrench, DollarSign,
  Bookmark, CalendarCheck, MessageSquare, PackageX, Layers,
} from "lucide-react";
import axios from "../../api/axiosInstance";
import SalesBarChart from "../../components/charts/SalesBarChart";
import { revenueChartState } from "../../components/charts/revenueChart";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import PageHeader from "../../components/common/PageHeader";
import { Skeleton, StatCard } from "../../ui/kit";
import { formatCurrency, formatCurrencyWhole } from "../../utils/formatters";

function Widget({ title, children }) {
  return (
    <section aria-label={title} className="rounded-ae border border-line bg-surface p-5">
      <h2 className="ae-display mb-4 text-xl uppercase text-ink">{title}</h2>
      {children}
    </section>
  );
}

export default function DashboardPage() {
  const stats = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => axios.get("/api/v1/dashboard/stats").then((r) => r.data),
  });
  const monthly = useQuery({
    queryKey: ["dashboard-monthly"],
    queryFn: () => axios.get("/api/v1/dashboard/monthly").then((r) => r.data),
  });
  const topStaff = useQuery({
    queryKey: ["dashboard-top-staff"],
    queryFn: () => axios.get("/api/v1/dashboard/top-staff").then((r) => r.data),
  });
  const s = stats.data;
  const monthlyData = monthly.data ?? [];
  const staffData = topStaff.data ?? [];

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Administration" title="Dashboard" description="Showroom performance overview" />

      {/* KPI cards */}
      {stats.isPending ? (
        <div role="status" aria-label="Loading figures" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28 rounded-ae" />)}
        </div>
      ) : stats.isError ? (
        <ErrorState message="The dashboard figures could not load." onRetry={() => stats.refetch()} />
      ) : (
        <>
          <section aria-label="Showroom figures" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard icon={Car} label="Vehicle listings" value={s?.total_vehicles ?? 0} />
            <StatCard icon={Layers} label="Units in stock" value={s?.units_in_stock ?? 0} tone="info" />
            <StatCard icon={CheckCircle} label="Available" value={s?.available_vehicles ?? 0} tone="success" />
            <StatCard icon={TrendingUp} label="Sold this month" value={s?.sold_this_month ?? 0} tone="accent" />
            <StatCard icon={DollarSign} label="Revenue (month)" value={formatCurrencyWhole(s?.total_revenue_this_month ?? 0)} tone="success" />
            <StatCard icon={Wrench} label="Pending service" value={s?.pending_service_jobs ?? 0} tone="warning" />
          </section>

          <section aria-labelledby="storefront-title">
            <h2 id="storefront-title" className="ae-label mb-3 text-ink-muted">Storefront activity</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard icon={Bookmark} label="Active reservations" value={s?.active_reservations ?? 0} />
              <StatCard icon={CalendarCheck} label="Pending test drive requests" value={s?.pending_test_drive_requests ?? 0} tone="info" />
              <StatCard icon={MessageSquare} label="Open enquiries" value={s?.open_enquiries ?? 0} tone="info" />
              <StatCard icon={PackageX} label="Out-of-stock with requests" value={s?.out_of_stock_with_requests ?? 0} tone="danger" />
            </div>
          </section>
        </>
      )}

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Widget title="Monthly revenue">
          {{
            loading: <div role="status" className="h-[280px]"><span className="sr-only">Loading monthly revenue…</span><Skeleton className="h-full w-full" /></div>,
            error: <ErrorState message="Monthly revenue could not load." onRetry={() => monthly.refetch()} />,
            empty: <EmptyState compact title="No revenue yet" message="Completed sales appear here by month." />,
            chart: <SalesBarChart data={monthlyData} />,
          }[revenueChartState(monthly)]}
        </Widget>

        <Widget title="Top sales staff">
          {topStaff.isPending ? <LoadingSpinner inline message="Loading..." />
            : topStaff.isError ? <ErrorState message="Top sales staff could not load." onRetry={() => topStaff.refetch()} />
              : staffData.length === 0 ? <EmptyState compact title="No sales recorded yet" message="Staff appear here after their first sale." />
                : (
                  <ol className="divide-y divide-line">
                    {staffData.map((st, i) => (
                      <li key={st.staff_id} className="flex items-center justify-between gap-4 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="ae-display flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-night text-sm text-white" style={{ fontVariantNumeric: "lining-nums" }}>
                            <span className="sr-only">Rank </span>{i + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">{st.staff_name}</p>
                            <p className="text-xs text-ink-muted">{st.total_sales} sale{st.total_sales !== 1 ? "s" : ""}</p>
                          </div>
                        </div>
                        <span className="ae-tabular text-sm font-semibold text-ink">{formatCurrency(st.total_commission)}<span className="sr-only"> commission</span></span>
                      </li>
                    ))}
                  </ol>
                )}
        </Widget>
      </div>
    </div>
  );
}
