import { describe, expect, it } from "vitest";
import { commissionTotals } from "./commissionTotals";

describe("commissionTotals", () => {
  it("adds amounts by status and overall, in cents", () => {
    const t = commissionTotals([
      { status: "Pending", commission_amt: "497.50" },
      { status: "Paid", commission_amt: 0.1 },
      { status: "Paid", commission_amt: 0.2 },
      { status: "Approved", commission_amt: 100 },
    ]);
    expect(t).toEqual({ Pending: 497.5, Approved: 100, Paid: 0.3, total: 597.8 });
  });

  it("is zero for no rows", () => {
    expect(commissionTotals([])).toEqual({ Pending: 0, Approved: 0, Paid: 0, total: 0 });
  });
});
