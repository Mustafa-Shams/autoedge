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

describe('Phase 8c: clock times and purchase dates', () => {
  it('formats API clock times on a 12-hour clock', async () => {
    const { formatAccountTime } = await import('./accountDates');
    expect(formatAccountTime('09:00')).toBe('9:00 AM');
    expect(formatAccountTime('12:00')).toBe('12:00 PM');
    expect(formatAccountTime('17:30:00')).toBe('5:30 PM');
    expect(formatAccountTime('00:15')).toBe('12:15 AM');
    expect(formatAccountTime('soon')).toBe('soon');
  });

  it('shows days without a leading zero', () => {
    expect(formatAccountDate('2026-12-05')).toBe('Dec 5, 2026');
  });

  it('the purchase card shows the same event time as the wallet statement', async () => {
    const { formatPurchaseDate } = await import('./accountDates');
    // sale_date and the wallet payment's created_at for one purchase (same UTC instant, as stored on Neon).
    const sale = { date: '2026-11-28T17:02:59.337451' };
    const walletTxnCreatedAt = '2026-11-28T17:02:59.777517';
    expect(formatPurchaseDate(sale)).toBe(formatAccountDateTime(walletTxnCreatedAt));
    expect(formatPurchaseDate(sale)).toBe(KARACHI ? 'Nov 28, 2026, 10:02 PM' : 'Nov 28, 2026, 5:02 PM');
    // An evening purchase in Karachi (19:30 UTC) is the next local day there, like the statement.
    expect(formatPurchaseDate({ date: '2026-11-28T19:30:00' })).toBe(KARACHI ? 'Nov 29, 2026, 12:30 AM' : 'Nov 28, 2026, 7:30 PM');
    expect(formatPurchaseDate({})).toBe('—');
  });
});
