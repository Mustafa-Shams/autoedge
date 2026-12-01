import { describe, expect, it } from 'vitest';
import { safeServiceReturn, withCar } from './serviceReturn';

describe('service booking return path', () => {
  it('accepts only the in-app booking page', () => {
    expect(safeServiceReturn('/account/service-bookings/new?service=3')).toBe('/account/service-bookings/new?service=3');
    for (const bad of ['https://evil.example/account/service-bookings/new', '//evil.example', '/account/garage', '', null]) {
      expect(safeServiceReturn(bad)).toBeNull();
    }
  });

  it('returns to the booking with the new car chosen and the service kept', () => {
    expect(withCar('/account/service-bookings/new?service=3', 12)).toBe('/account/service-bookings/new?service=3&car=12');
    expect(withCar('/account/service-bookings/new', 5)).toBe('/account/service-bookings/new?car=5');
  });
});
