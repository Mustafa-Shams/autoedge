/**
 * accountDates — the ONE place the account area formats dates and times (Phase 8).
 * Every account page goes through these functions. Today they keep the exact old behaviour (they delegate to
 * utils/formatters and the browser's toLocale* calls). When the Neon timezone is confirmed, switching to the central
 * apiDate.js parser is a change in this file only (e.g. `const parse = parseApiDate;`).
 */
import { formatCountdown, formatDate, formatDateTime, formatRelativeTime } from './formatters';

/** How an API date value becomes a Date. Today: the old behaviour (`new Date(value)`). */
const parse = (value) => (value instanceof Date ? value : new Date(value));

export const formatAccountDate = (value, opts) => formatDate(value, opts);
export const formatAccountDateTime = (value) => formatDateTime(value);
export const formatAccountRelative = (value) => formatRelativeTime(value);
export const formatAccountCountdown = (value) => formatCountdown(value);

/** `new Date(value).toLocaleString(undefined, opts)` as the deal and trade-in pages used it. */
export function formatAccountLocale(value, opts) {
  return parse(value).toLocaleString(undefined, opts);
}

/** Calendar labels for dates the page builds itself (service booking day picker): `toLocaleDateString('en-US', opts)`. */
export function formatAccountDay(date, opts) {
  return parse(date).toLocaleDateString('en-US', opts);
}
