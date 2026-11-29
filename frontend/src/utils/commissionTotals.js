/** Commission totals by status for the rows shown (Phase 9b). Sums in cents so "$497.50" never drifts. */
export function commissionTotals(rows = []) {
  const cents = { Pending: 0, Approved: 0, Paid: 0, total: 0 };
  for (const row of rows) {
    const c = Math.round((Number(row.commission_amt) || 0) * 100);
    if (row.status in cents) cents[row.status] += c;
    cents.total += c;
  }
  return Object.fromEntries(Object.entries(cents).map(([k, v]) => [k, v / 100]));
}
