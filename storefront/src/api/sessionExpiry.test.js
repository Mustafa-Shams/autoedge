import { describe, expect, it } from 'vitest';
import { isExpiredSession, PASSWORD_CHECK } from './sessionExpiry';

const err = (status, config) => ({ response: { status }, config });

describe('isExpiredSession', () => {
  it('treats a 401 from a store call as an expired session', () => {
    expect(isExpiredSession(err(401, { url: '/store/me' }))).toBe(true);
    expect(isExpiredSession(err(401, { url: '/store/reservations/quote/18' }))).toBe(true);
  });

  it('keeps the customer signed in when a password-confirmation call returns 401 (wrong password)', () => {
    expect(isExpiredSession(err(401, { url: '/store/reservations', ...PASSWORD_CHECK }))).toBe(false);
    expect(isExpiredSession(err(401, { url: '/store/purchases', ...PASSWORD_CHECK }))).toBe(false);
    expect(isExpiredSession(err(401, { url: '/store/service-bookings', ...PASSWORD_CHECK }))).toBe(false);
    expect(isExpiredSession(err(401, { url: '/store/me/change-password', ...PASSWORD_CHECK }))).toBe(false);
  });

  it('ignores other statuses, public calls and network errors', () => {
    expect(isExpiredSession(err(403, { url: '/store/me' }))).toBe(false);
    expect(isExpiredSession(err(402, { url: '/store/reservations', ...PASSWORD_CHECK }))).toBe(false);
    expect(isExpiredSession(err(401, { url: '/auth/login' }))).toBe(false);
    expect(isExpiredSession(err(401, { url: '/public/vehicles' }))).toBe(false);
    expect(isExpiredSession({ message: 'Network Error' })).toBe(false);
    expect(isExpiredSession(undefined)).toBe(false);
  });
});
