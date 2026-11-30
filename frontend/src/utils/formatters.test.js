import { describe, expect, it } from "vitest";
import { formatCurrency, formatCurrencyOrDash, formatCurrencyWhole } from "./formatters";

describe("staff money helpers", () => {
  it("always shows two decimals for money", () => {
    expect(formatCurrency(77400)).toBe("$77,400.00");
    expect(formatCurrency("497.5")).toBe("$497.50");
    expect(formatCurrency(12.345)).toBe("$12.35");
    expect(formatCurrency(null)).toBe("$0.00");
  });

  it("shows a dash when there is no amount", () => {
    expect(formatCurrencyOrDash(null)).toBe("—");
    expect(formatCurrencyOrDash("")).toBe("—");
    expect(formatCurrencyOrDash(0)).toBe("$0.00");
  });

  it("uses whole dollars only for big stat cards", () => {
    expect(formatCurrencyWhole(77400)).toBe("$77,400");
    expect(formatCurrencyWhole("77399.6")).toBe("$77,400");
  });
});
