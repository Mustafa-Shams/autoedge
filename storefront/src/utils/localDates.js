/**
 * localDates — shared helper for showing API dates in the viewer's local time (storefront).
 * Production (Neon) runs in UTC: naive API timestamps are UTC instants, read with apiDate.parseApiDate;
 * date-only values stay calendar days. Output never contains a time-zone name ("GMT+5").
 * Used by the public car pages (review dates) and by utils/accountDates.js (account area, Reserve modal).
 */
import { parseApiDate } from './apiDate';
import { formatDate, formatDateTime } from './formatters';

/** API value (string, number or Date) -> Date or null. */
export const parseLocal = (value) => parseApiDate(value);

/** "Dec 12, 2026" (same options as formatters.formatDate). */
export const formatLocalDate = (value, opts) => formatDate(parseLocal(value), opts);

/** "Dec 12, 2026, 5:00 PM". */
export const formatLocalDateTime = (value) => formatDateTime(parseLocal(value));

/** "Sat, Dec 12, 2026 at 5:38 PM" — no zone name. */
export function formatLocalDayAtTime(value) {
  const date = parseLocal(value);
  if (!date) return '—';
  const day = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(date);
  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).format(date);
  return `${day} at ${time}`;
}
