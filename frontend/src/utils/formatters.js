/*
 * Staff formatters. Phase 9a: dates go through the shared display helper (utils/displayDates.js): API timestamps
 * are read as UTC (apiDate.js) and shown in local time, "Nov 28, 2026" / "Nov 28, 2026, 4:53 PM".
 */
import { formatDisplayDate, formatDisplayDateTime, formatDisplayTime } from "./displayDates";

/** Whole dollars when there are no cents ("$77,400"), otherwise two decimals ("$497.50", never "$497.5"). */
export function formatCurrency(amount, currency = "USD") {
  const n = Number(amount) || 0;
  const cents = Math.round(n * 100) % 100 !== 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(n);
}

export const formatDate = (dateStr) => formatDisplayDate(dateStr);
export const formatDateTime = (dateStr) => formatDisplayDateTime(dateStr);
export const formatTime = (value) => formatDisplayTime(value);

export function formatNumber(num) {
  return new Intl.NumberFormat("en-US").format(Number(num) || 0);
}
