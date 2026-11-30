/*
 * Monthly revenue card state (Phase 10 fixes). The card is never an empty box: a skeleton while loading, an error
 * with Retry, "No revenue yet" when there is no month or every month is $0, otherwise the chart.
 */
export function hasRevenue(data) {
  return Array.isArray(data) && data.some((d) => Number(d?.revenue) > 0);
}

export function revenueChartState({ isPending, isError, data }) {
  if (isPending) return "loading";
  if (isError) return "error";
  return hasRevenue(data) ? "chart" : "empty";
}
