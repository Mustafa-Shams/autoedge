/*
 * Test-drive dates (Phase 10). Dates are sent as the customer's LOCAL calendar day ("2026-12-03"); toISOString()
 * would turn local midnight–5 AM (Karachi, UTC+5) into the previous UTC day. The picker offers the next 30 days
 * from tomorrow, Monday to Saturday (the showroom is closed on Sunday), so a past day can never be chosen.
 */
export function localDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function validTestDriveDates(today = new Date(), days = 30) {
  const dates = [];
  for (let i = 1; i <= days; i += 1) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    if (d.getDay() !== 0) dates.push(d);
  }
  return dates;
}
