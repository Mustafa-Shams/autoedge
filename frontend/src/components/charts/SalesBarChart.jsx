import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { formatCurrency } from "../../utils/formatters";
import ChartFrame from "./ChartFrame";

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-ae-sm border border-line bg-surface px-3 py-2 shadow-ae-card">
        <p className="text-xs text-ink-muted">{label}</p>
        <p className="ae-tabular text-sm font-semibold text-ink">{formatCurrency(payload[0].value)}</p>
      </div>
    );
  }
  return null;
};

/* Drawn inside ChartFrame (real width only). Phase 10 fixes: no entry animation. Every re-measure (rotating a phone,
 * resizing, a full-page capture) redrew the chart and restarted the bars from zero height, and paused animations
 * (background tab) left them at zero, so the card could show axes with no bar. The bars are now complete at once. */
export default function SalesBarChart({ data }) {
  const label = `Monthly revenue: ${data.map((d) => `${d.month} ${formatCurrency(d.revenue)}`).join(", ")}`;
  return (
    <ChartFrame height={280} ready label={label}>
      {({ width, height }) => (
        <BarChart width={width} height={height} data={data} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--ae-line)" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "var(--ae-ink-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "var(--ae-ink-muted)", fontSize: 12 }} axisLine={false} tickLine={false}
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(26,26,26,0.04)" }} />
          <Bar dataKey="revenue" fill="var(--ae-accent)" radius={[4, 4, 0, 0]} maxBarSize={40}
            isAnimationActive={false} />
        </BarChart>
      )}
    </ChartFrame>
  );
}
