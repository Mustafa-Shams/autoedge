import { describe, expect, it } from 'vitest';
import {
  formatAccountCountdown, formatAccountDate, formatAccountDateTime, formatAccountDay, formatAccountDayAtTime,
  formatAccountLocale, formatAccountRelative,
} from './accountDates';

// The suite runs twice: TZ=Asia/Karachi (UTC+5, no DST) and TZ=UTC.
const ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
const KARACHI = ZONE === 'Asia/Karachi';
const NOON_UTC = '2026-12-12T12:00:00'; // naive API value = 12:00 UTC (production runs in UTC)

describe('account dates read API timestamps as UTC and show local time', () => {
  it('runs in one of the two expected zones', () => {
    expect(['Asia/Karachi', 'UTC', 'Etc/UTC']).toContain(ZONE);
  });

  it('a stored 12:00 UTC value shows as 5:00 PM in Karachi and 12:00 PM in UTC', () => {
    expect(formatAccountDateTime(NOON_UTC)).toBe(KARACHI ? 'Dec 12, 2026, 5:00 PM' : 'Dec 12, 2026, 12:00 PM');
    expect(formatAccountDayAtTime(NOON_UTC)).toBe(KARACHI ? 'Sat, Dec 12, 2026 at 5:00 PM' : 'Sat, Dec 12, 2026 at 12:00 PM');
  });

  it('keeps explicit offsets and microseconds', () => {
    expect(formatAccountDayAtTime('2026-12-12T12:00:00.566125+00:00')).toBe(KARACHI ? 'Sat, Dec 12, 2026 at 5:00 PM' : 'Sat, Dec 12, 2026 at 12:00 PM');
  });

  it('crosses midnight correctly (21:30 UTC is the next day in Karachi)', () => {
    expect(formatAccountDate('2026-12-12T21:30:00')).toBe(KARACHI ? 'Dec 13, 2026' : 'Dec 12, 2026');
  });

  it('date-only values stay the same calendar day in every zone', () => {
    expect(formatAccountDate('2026-12-03')).toBe('Dec 3, 2026');
    expect(formatAccountDay('2026-12-03', { weekday: 'short', month: 'short', day: 'numeric' })).toBe('Thu, Dec 3');
    expect(formatAccountDay(new Date(2026, 11, 3), { weekday: 'short', month: 'short', day: 'numeric' })).toBe('Thu, Dec 3');
  });

  it('locale and relative helpers work on the parsed instant', () => {
    expect(formatAccountLocale(NOON_UTC, { timeStyle: 'short', hourCycle: 'h12' })).toMatch(KARACHI ? /^5:00\s?PM$/i : /^12:00\s?PM$/i);
    const inOneHour = new Date(Date.now() + 3600e3).toISOString().replace('Z', '');
    expect(formatAccountRelative(inOneHour)).not.toBe('—');
    expect(formatAccountCountdown(new Date(Date.now() + 2 * 86400e3).toISOString().replace('Z', '')).expired).toBe(false);
  });

  it('handles missing values', () => {
    expect(formatAccountDate(null)).toBe('—');
    expect(formatAccountDateTime(undefined)).toBe('—');
    expect(formatAccountDayAtTime('')).toBe('—');
    expect(formatAccountLocale(null)).toBe('—');
  });
});

describe('shared localDates helper (car page review dates)', () => {
  it('shows review dates in local time without a zone name', async () => {
    const { formatLocalDate, formatLocalDayAtTime } = await import('./localDates');
    expect(formatLocalDate('2026-12-12T21:30:00')).toBe(KARACHI ? 'Dec 13, 2026' : 'Dec 12, 2026');
    expect(formatLocalDayAtTime(NOON_UTC)).not.toMatch(/GMT|UTC|PKT/);
  });
});
