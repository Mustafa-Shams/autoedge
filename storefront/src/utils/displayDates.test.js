// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { describe, expect, it } from 'vitest';
import { formatDisplayDate, formatDisplayDateTime, formatDisplayTime } from './displayDates';

// Runs under TZ=Asia/Karachi (UTC+5) and TZ=UTC.
const KARACHI = Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Karachi';

describe('displayDates (shared display format)', () => {
  it('reads naive API timestamps as UTC and shows local time', () => {
    expect(formatDisplayDateTime('2026-11-28T11:53:00')).toBe(KARACHI ? 'Nov 28, 2026, 4:53 PM' : 'Nov 28, 2026, 11:53 AM');
    expect(formatDisplayDateTime('2026-11-28T11:53:00.123456+00:00')).toBe(KARACHI ? 'Nov 28, 2026, 4:53 PM' : 'Nov 28, 2026, 11:53 AM');
  });

  it('formats dates without a leading zero and keeps date-only values on their day', () => {
    expect(formatDisplayDate('2026-12-05')).toBe('Dec 5, 2026');
    expect(formatDisplayDate('2026-11-28T21:30:00')).toBe(KARACHI ? 'Nov 29, 2026' : 'Nov 28, 2026');
  });

  it('formats clock times on a 12-hour clock', () => {
    expect(formatDisplayTime('09:00')).toBe('9:00 AM');
    expect(formatDisplayTime('17:30:00')).toBe('5:30 PM');
    expect(formatDisplayTime('00:05')).toBe('12:05 AM');
    expect(formatDisplayTime('2026-11-28T12:00:00')).toBe(KARACHI ? '5:00 PM' : '12:00 PM');
  });

  it('returns a dash for missing values and leaves other text alone', () => {
    expect(formatDisplayDate(null)).toBe('—');
    expect(formatDisplayDateTime('')).toBe('—');
    expect(formatDisplayTime(undefined)).toBe('—');
    expect(formatDisplayTime('Morning')).toBe('Morning');
  });
});
