// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/**
 * displayDates — one display format for API dates in both apps (shared; synced from packages/ui-kit/utils).
 * Reads API values with parseApiDate (naive timestamps are UTC, production runs in UTC; date-only values stay
 * calendar days) and shows them in the viewer's local time:
 *   date        "Nov 28, 2026"
 *   date + time "Nov 28, 2026, 4:53 PM"
 *   clock time  "9:00 AM" (API clock strings such as "09:00")
 * No time-zone names, no leading zero in the day, 12-hour clock.
 */
import { parseApiDate } from './apiDate';

const DATE = { year: 'numeric', month: 'short', day: 'numeric' };
const TIME = { hour: 'numeric', minute: '2-digit', hour12: true };

/** "Nov 28, 2026" or "—". */
export function formatDisplayDate(value) {
  const d = parseApiDate(value);
  return d ? new Intl.DateTimeFormat('en-US', DATE).format(d) : '—';
}

/** "Nov 28, 2026, 4:53 PM" or "—". */
export function formatDisplayDateTime(value) {
  const d = parseApiDate(value);
  return d ? new Intl.DateTimeFormat('en-US', { ...DATE, ...TIME }).format(d) : '—';
}

/** API clock string "09:00" / "17:30:00" -> "9:00 AM" / "5:30 PM"; a timestamp -> its local time; other text unchanged. */
export function formatDisplayTime(value) {
  const text = String(value ?? '').trim();
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(text);
  if (m) {
    const h = Number(m[1]);
    return `${h % 12 === 0 ? 12 : h % 12}:${m[2]} ${h >= 12 ? 'PM' : 'AM'}`;
  }
  const d = text ? parseApiDate(text) : null;
  return d ? new Intl.DateTimeFormat('en-US', TIME).format(d) : (text || '—');
}
