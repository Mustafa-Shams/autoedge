import { describe, expect, it } from 'vitest';
import {
  formatAccountCountdown, formatAccountDate, formatAccountDateTime, formatAccountDay, formatAccountLocale, formatAccountRelative,
} from './accountDates';
import { formatCountdown, formatDate, formatDateTime, formatRelativeTime } from './formatters';

// The helper must keep today's output exactly (the switch to apiDate.js comes later, in this file only).
const API = '2026-11-26T12:19:59';

describe('accountDates keeps the old behaviour', () => {
  it('delegates to the existing formatters', () => {
    expect(formatAccountDate(API)).toBe(formatDate(API));
    expect(formatAccountDate(API, { year: 'numeric' })).toBe(formatDate(API, { year: 'numeric' }));
    expect(formatAccountDateTime(API)).toBe(formatDateTime(API));
    expect(formatAccountRelative(API)).toBe(formatRelativeTime(API));
    expect(formatAccountCountdown(API)).toEqual(formatCountdown(API));
  });

  it('matches the raw toLocale calls the pages used', () => {
    const opts = { dateStyle: 'medium', timeStyle: 'long' };
    expect(formatAccountLocale(API, opts)).toBe(new Date(API).toLocaleString(undefined, opts));
    expect(formatAccountLocale(API)).toBe(new Date(API).toLocaleString());
    const d = new Date(2026, 11, 3);
    expect(formatAccountDay(d, { weekday: 'short', month: 'short', day: 'numeric' })).toBe('Thu, Dec 3');
  });

  it('handles missing values like the old formatters', () => {
    expect(formatAccountDate(null)).toBe(formatDate(null));
    expect(formatAccountDateTime(undefined)).toBe(formatDateTime(undefined));
  });
});
