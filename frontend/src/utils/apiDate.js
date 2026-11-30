// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/*
 * Central parsing/formatting for timestamps coming from the AutoEdge API.
 *
 * The API sends three forms (see docs/UI_SPEC.md, risk R1):
 *   1. naive UTC              "2026-11-26T12:19:59.566125"        (most columns, e.g. email_outbox.created_at)
 *   2. explicit offset        "2026-11-26T12:19:50.616158+00:00"  (deal timeline events)
 *   3. DB-default naive       "2026-11-26T17:19:49.955957"        (e.g. sales.sale_date, filled by PostgreSQL now()
 *                                                                   in the database session time zone)
 * Form 1 must be read as UTC; browsers read a naive string as LOCAL time, which shifts it by the user's offset.
 * Form 3 is read in `sourceZone` (default UTC). Which zone production uses is pending Neon's SHOW timezone,
 * so callers for DB-default columns are wired in a later phase.
 *
 * Date-only strings ("2026-11-28") are calendar dates, not instants: they parse to local midnight so the
 * same day is shown in every zone.
 */

const OFFSET = /(?:Z|[+-]\d{2}(?::?\d{2})?)$/i;
const NAIVE = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?$/;
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Offset of `zone` from UTC at the instant `utcMs`, in milliseconds. */
function zoneOffset(utcMs, zone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(utcMs));
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/** Instant for a wall-clock time in `zone`. */
function fromZonedWallTime([y, mo, d, h, mi, s, ms], zone) {
  const wall = Date.UTC(y, mo - 1, d, h, mi, s, ms);
  if (zone === 'UTC') return wall;
  let guess = wall - zoneOffset(wall, zone);
  const second = wall - zoneOffset(guess, zone);
  if (second !== guess) guess = second;
  return guess;
}

/**
 * Parse an API timestamp into a Date (or null).
 * @param {string|number|Date|null|undefined} value
 * @param {{ sourceZone?: string }} [options] zone for naive strings (default "UTC")
 */
export function parseApiDate(value, { sourceZone = 'UTC' } = {}) {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  if (typeof value === 'number') return new Date(value);
  const text = String(value).trim();

  const dateOnly = DATE_ONLY.exec(text);
  if (dateOnly) return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));

  if (OFFSET.test(text)) {
    // Trim sub-millisecond digits, which some engines reject.
    const normalised = text.replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1');
    const parsed = new Date(normalised);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const naive = NAIVE.exec(text);
  if (!naive) return null;
  const ms = Number((naive[7] || '0').padEnd(3, '0').slice(0, 3));
  const fields = [naive[1], naive[2], naive[3], naive[4], naive[5], naive[6] || '0'].map(Number);
  return new Date(fromZonedWallTime([...fields, ms], sourceZone));
}

const DEFAULTS = {
  dateTime: { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' },
  date: { year: 'numeric', month: 'short', day: 'numeric' },
  time: { hour: 'numeric', minute: '2-digit' },
};

function format(value, kind, { timeZone, locale = 'en-US', sourceZone, ...options } = {}) {
  const date = parseApiDate(value, { sourceZone });
  if (!date) return '';
  return new Intl.DateTimeFormat(locale, { ...DEFAULTS[kind], ...options, timeZone }).format(date);
}

/** "Nov 26, 2026, 5:19 PM" in the viewer's zone (or `timeZone`). */
export const formatApiDateTime = (value, options) => format(value, 'dateTime', options);
/** "Nov 26, 2026". */
export const formatApiDate = (value, options) => format(value, 'date', options);
/** "5:19 PM". */
export const formatApiTime = (value, options) => format(value, 'time', options);

/** Milliseconds from `now` until the API timestamp (negative when past). */
export function msUntil(value, now = Date.now(), options) {
  const date = parseApiDate(value, options);
  return date ? date.getTime() - now : null;
}
