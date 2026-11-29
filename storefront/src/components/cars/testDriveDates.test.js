import { describe, expect, it } from 'vitest';
import { localDateStr, validTestDriveDates } from './testDriveDates';

describe('test-drive dates', () => {
  it('sends the local calendar day, also just after local midnight', () => {
    expect(localDateStr(new Date(2026, 11, 3, 0, 30))).toBe('2026-12-03');
    expect(localDateStr(new Date(2026, 11, 3, 23, 59))).toBe('2026-12-03');
  });

  it('starts tomorrow, skips Sundays and never offers a past day', () => {
    const today = new Date(2026, 10, 28, 22, 0); // Saturday evening
    const dates = validTestDriveDates(today).map(localDateStr);
    expect(dates[0]).toBe('2026-11-30'); // Sunday 29th skipped → Monday
    expect(dates).not.toContain('2026-11-28');
    expect(dates.every((d) => new Date(d + 'T12:00:00').getDay() !== 0)).toBe(true);
  });
});
