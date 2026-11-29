// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { describe, expect, it } from 'vitest';
import { expiredLoginUrl, safeNext } from './loginReturn';

describe('login return', () => {
  it('returns to the page the user was on', () => {
    expect(safeNext('/customers?page=2', '/today')).toBe('/customers?page=2');
    expect(expiredLoginUrl({ pathname: '/customers', search: '?page=2' })).toBe('/login?expired=1&next=%2Fcustomers%3Fpage%3D2');
  });

  it('never leaves the app or loops back to the login page', () => {
    expect(safeNext('https://evil.example', '/today')).toBe('/today');
    expect(safeNext('//evil.example', '/today')).toBe('/today');
    expect(safeNext('/\\evil', '/today')).toBe('/today');
    expect(safeNext('/login?next=/x', '/today')).toBe('/today');
    expect(safeNext(null, '/account')).toBe('/account');
  });
});
