// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/*
 * Run under both TZ=Asia/Karachi and TZ=UTC (npm.cmd test does both via scripts/test-timezones.mjs).
 * Values are the real ones recorded from the local API on 2026-11-26 (docs/UI_SPEC.md, section 7).
 */
import { describe, expect, it } from 'vitest';
import { formatApiDate, formatApiDateTime, formatApiTime, msUntil, parseApiDate } from './apiDate';

const zone = process.env.TZ || 'UTC';
const flat = (s) => s.replace(/\s+/g, ' ');   // Intl may use narrow no-break spaces before AM/PM

describe(`runner time zone (${zone})`, () => {
  it('is applied to this process', () => {
    const offset = new Date(2026, 0, 1).getTimezoneOffset();
    expect(offset).toBe(zone === 'Asia/Karachi' ? -300 : 0);
  });

  it('shows why the old code was wrong: the browser reads a naive string as local time', () => {
    const legacy = new Date('2026-11-26T12:19:59');
    expect(legacy.toISOString()).toBe(zone === 'Asia/Karachi' ? '2026-11-26T07:19:59.000Z' : '2026-11-26T12:19:59.000Z');
  });
});

describe('form 1: naive UTC (e.g. Email Log created_at)', () => {
  const value = '2026-11-26T12:19:59.566125';

  it('parses as UTC regardless of the runner zone', () => {
    expect(parseApiDate(value).toISOString()).toBe('2026-11-26T12:19:59.566Z');
  });

  it('displays 5:19 PM for a viewer in Asia/Karachi and 12:19 PM in UTC', () => {
    expect(flat(formatApiTime(value, { timeZone: 'Asia/Karachi' }))).toBe('5:19 PM');
    expect(flat(formatApiTime(value, { timeZone: 'UTC' }))).toBe('12:19 PM');
    expect(flat(formatApiDateTime(value, { timeZone: 'Asia/Karachi' }))).toBe('Nov 26, 2026, 5:19 PM');
  });

  it('uses the process zone when no timeZone is given', () => {
    expect(flat(formatApiTime(value))).toBe(zone === 'Asia/Karachi' ? '5:19 PM' : '12:19 PM');
  });

  it('accepts a space separator and seconds-free values', () => {
    expect(parseApiDate('2026-11-26 12:19').toISOString()).toBe('2026-11-26T12:19:00.000Z');
  });
});

describe('form 2: explicit offset (deal timeline events)', () => {
  it('keeps UTC offsets', () => {
    expect(parseApiDate('2026-11-26T12:19:50.616158+00:00').toISOString()).toBe('2026-11-26T12:19:50.616Z');
    expect(parseApiDate('2026-11-26T12:19:50Z').toISOString()).toBe('2026-11-26T12:19:50.000Z');
  });

  it('honours non-UTC offsets', () => {
    expect(parseApiDate('2026-11-26T17:19:50+05:00').toISOString()).toBe('2026-11-26T12:19:50.000Z');
    expect(parseApiDate('2026-11-26T17:19:50+0500').toISOString()).toBe('2026-11-26T12:19:50.000Z');
  });

  it('displays the same wall time as form 1 for the same instant', () => {
    expect(flat(formatApiTime('2026-11-26T12:19:50.616158+00:00', { timeZone: 'Asia/Karachi' }))).toBe('5:19 PM');
  });
});

describe('form 3: DB-default naive timestamp (e.g. sales.sale_date)', () => {
  const value = '2026-11-26T17:19:49.955957';

  it('is read in the database session zone when that zone is Asia/Karachi (local test server)', () => {
    expect(parseApiDate(value, { sourceZone: 'Asia/Karachi' }).toISOString()).toBe('2026-11-26T12:19:49.955Z');
    expect(flat(formatApiTime(value, { sourceZone: 'Asia/Karachi', timeZone: 'Asia/Karachi' }))).toBe('5:19 PM');
  });

  it('is read as UTC when the database session zone is UTC (expected for Neon; to be confirmed)', () => {
    expect(parseApiDate(value).toISOString()).toBe('2026-11-26T17:19:49.955Z');
  });

  it('handles a zone with daylight saving at a DST boundary', () => {
    // 2026-03-29 03:30 in Europe/Berlin is CEST (+02:00).
    expect(parseApiDate('2026-03-29T03:30:00', { sourceZone: 'Europe/Berlin' }).toISOString()).toBe('2026-03-29T01:30:00.000Z');
  });
});

describe('calendar dates and edge cases', () => {
  it('keeps date-only values on the same calendar day in any zone', () => {
    const d = parseApiDate('2026-11-28');
    expect([d.getFullYear(), d.getMonth() + 1, d.getDate()]).toEqual([2026, 11, 28]);
    expect(formatApiDate('2026-11-28')).toBe('Nov 28, 2026');
  });

  it('returns null or an empty string for missing or invalid values', () => {
    expect(parseApiDate(null)).toBeNull();
    expect(parseApiDate('')).toBeNull();
    expect(parseApiDate('not a date')).toBeNull();
    expect(formatApiDateTime(undefined)).toBe('');
  });

  it('passes Date objects and epoch numbers through', () => {
    const d = new Date(Date.UTC(2026, 10, 26, 12, 0));
    expect(parseApiDate(d).getTime()).toBe(d.getTime());
    expect(parseApiDate(d.getTime()).getTime()).toBe(d.getTime());
  });

  it('computes countdowns from the parsed UTC instant', () => {
    const now = Date.UTC(2026, 10, 26, 12, 0, 0);
    expect(msUntil('2026-11-26T13:00:00', now)).toBe(3600 * 1000);
    expect(msUntil(null, now)).toBeNull();
  });
});
