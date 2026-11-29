import { describe, expect, it } from "vitest";
import { formatCurrency } from "./formatters";

describe("staff formatCurrency", () => {
  it("shows whole dollars without decimals and cents with two decimals", () => {
    expect(formatCurrency(77400)).toBe("$77,400");
    expect(formatCurrency("497.5")).toBe("$497.50");
    expect(formatCurrency(12.345)).toBe("$12.35");
    expect(formatCurrency(null)).toBe("$0");
  });
});
