/**
 * accountDates — the ONE place the account area (and the Reserve modal) formats API dates and times.
 * Every account page goes through these functions.
 *
 * Production (Neon) runs in UTC, so naive API timestamps are UTC instants. `parse` uses the central
 * apiDate.parseApiDate: naive strings are read as UTC, strings with an offset keep it, date-only strings
 * ("2026-12-03") stay calendar days. The result is shown in the viewer's local time zone.
 * The display formats are unchanged (same formatters as before).
 */
import { parseApiDate } from './apiDate';
import { formatCountdown, formatDate, formatDateTime, formatRelativeTime } from './formatters';

/** How an API date value becomes a Date (null when missing or invalid). */
const parse = (value) => parseApiDate(value);

export const formatAccountDate = (value, opts) => formatDate(parse(value), opts);
export const formatAccountDateTime = (value) => formatDateTime(parse(value));
export const formatAccountRelative = (value) => formatRelativeTime(parse(value));
export const formatAccountCountdown = (value) => formatCountdown(parse(value));

/** `toLocaleString(undefined, opts)` as the deal and trade-in pages used it, on the parsed instant. */
export function formatAccountLocale(value, opts) {
  const date = parse(value);
  return date ? date.toLocaleString(undefined, opts) : '—';
}

/** Calendar labels for dates the page builds itself (service booking day picker): `toLocaleDateString('en-US', opts)`. */
export function formatAccountDay(date, opts) {
  const d = parse(date);
  return d ? d.toLocaleDateString('en-US', opts) : '—';
}

/** "Sat, Dec 12, 2026 at 5:38 PM" in the viewer's time zone (Reserve modal hold expiry). No zone name. */
export function formatAccountDayAtTime(value) {
  const date = parse(value);
  if (!date) return '—';
  const day = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(date);
  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).format(date);
  return `${day} at ${time}`;
}
