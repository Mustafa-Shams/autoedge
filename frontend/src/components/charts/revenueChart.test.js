import { describe, expect, it } from "vitest";
import { hasRevenue, revenueChartState } from "./revenueChart";

describe("revenueChartState", () => {
  it("shows a skeleton while loading and the error while failed", () => {
    expect(revenueChartState({ isPending: true, isError: false, data: undefined })).toBe("loading");
    expect(revenueChartState({ isPending: false, isError: true, data: undefined })).toBe("error");
  });

  it("draws the chart when a month has revenue (November $77,400)", () => {
    expect(revenueChartState({ isPending: false, isError: false, data: [{ month: "Nov", year: 2026, revenue: 77400 }] })).toBe("chart");
  });

  it("says there is no revenue yet instead of an empty chart", () => {
    expect(revenueChartState({ isPending: false, isError: false, data: [] })).toBe("empty");
    expect(revenueChartState({ isPending: false, isError: false, data: [{ month: "Nov", revenue: 0 }] })).toBe("empty");
    expect(revenueChartState({ isPending: false, isError: false, data: null })).toBe("empty");
  });

  it("reads revenue sent as a string", () => {
    expect(hasRevenue([{ month: "Oct", revenue: "0.00" }, { month: "Nov", revenue: "77400.00" }])).toBe(true);
  });
});
