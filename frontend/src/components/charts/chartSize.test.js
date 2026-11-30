import { describe, expect, it } from "vitest";
import { chartSize } from "./chartSize";

describe("chartSize", () => {
  it("waits for a real width before a chart is drawn", () => {
    expect(chartSize(0, 280)).toBeNull();
    expect(chartSize(undefined, 280)).toBeNull();
    expect(chartSize(-4, 280)).toBeNull();
  });

  it("uses whole pixels once the frame has been laid out", () => {
    expect(chartSize(421.6, 280)).toEqual({ width: 421, height: 280 });
  });
});
