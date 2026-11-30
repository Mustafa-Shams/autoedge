/*
 * Staff formatters. Phase 9a: dates go through the shared display helper (utils/displayDates.js): API timestamps
 * are read as UTC (apiDate.js) and shown in local time, "Nov 28, 2026" / "Nov 28, 2026, 4:53 PM".
 */
import { formatDisplayDate, formatDisplayDateTime, formatDisplayTime } from "./displayDates";

/*
 * Money (Phase 9a fixes): every amount in the staff portal shows two decimals ("$497.50", "$28,500.00").
 * Only big stat-card figures use whole dollars (formatCurrencyWhole, "$77,400").
 */
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const wholeMoney = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 0 });

export function formatCurrency(amount) {
  return money.format(Number(amount) || 0);
}

/** Same as formatCurrency, but "—" when there is no amount (null, undefined or ""). */
export function formatCurrencyOrDash(amount) {
  return amount == null || amount === "" ? "—" : formatCurrency(amount);
}

/** Big stat cards only: whole dollars, rounded ("$77,400"). */
export function formatCurrencyWhole(amount) {
  return wholeMoney.format(Number(amount) || 0);
}

export const formatDate = (dateStr) => formatDisplayDate(dateStr);
export const formatDateTime = (dateStr) => formatDisplayDateTime(dateStr);
export const formatTime = (value) => formatDisplayTime(value);

export function formatNumber(num) {
  return new Intl.NumberFormat("en-US").format(Number(num) || 0);
}
