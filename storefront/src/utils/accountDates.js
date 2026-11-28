/**
 * accountDates — the ONE place the account area (and the Reserve modal) formats API dates and times.
 * Every account page goes through these functions. They build on utils/localDates.js:
 * naive API timestamps are UTC (production runs in UTC) and are shown in the viewer's local time;
 * date-only values stay calendar days; no time-zone names are shown. Display formats are unchanged.
 */
import { formatCountdown, formatRelativeTime } from './formatters';
import { formatLocalDate, formatLocalDateTime, formatLocalDayAtTime, parseLocal } from './localDates';

const parse = parseLocal;

export const formatAccountDate = formatLocalDate;
export const formatAccountDateTime = formatLocalDateTime;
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

/** "Sat, Dec 12, 2026 at 5:38 PM" in the viewer's time zone (Reserve modal and deal hold expiry). No zone name. */
export const formatAccountDayAtTime = formatLocalDayAtTime;
