import { useState } from "react";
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

/* Phase 9a fixes: drawn inside ChartFrame (real width only); data-chart-ready turns true when the bars finish. */
export default function SalesBarChart({ data }) {
  const [animated, setAnimated] = useState(false);
  const label = `Monthly revenue: ${data.map((d) => `${d.month} ${formatCurrency(d.revenue)}`).join(", ")}`;
  return (
    <ChartFrame height={280} ready={animated} label={label}>
      {({ width, height }) => (
        <BarChart width={width} height={height} data={data} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E6E6E6" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "#5B6470", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#5B6470", fontSize: 12 }} axisLine={false} tickLine={false}
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(26,26,26,0.04)" }} />
          <Bar dataKey="revenue" fill="#B0101E" radius={[4, 4, 0, 0]} maxBarSize={40}
            animationDuration={600} onAnimationEnd={() => setAnimated(true)} />
        </BarChart>
      )}
    </ChartFrame>
  );
}
