import { describe, expect, it } from 'vitest';
import { formatDisplayPrice, formatPrice } from './formatters';

describe('formatDisplayPrice', () => {
  it('drops .00 cents', () => {
    expect(formatDisplayPrice(265000)).toBe('$265,000');
    expect(formatDisplayPrice('265000.00')).toBe('$265,000');
    expect(formatDisplayPrice(0)).toBe('$0');
  });

  it('keeps real cents with two decimals (never rounds them away)', () => {
    expect(formatDisplayPrice('28500.50')).toBe('$28,500.50');
    expect(formatDisplayPrice(28500.5)).toBe('$28,500.50');
    expect(formatDisplayPrice('99.99')).toBe('$99.99');
    expect(formatDisplayPrice('1234.05')).toBe('$1,234.05');
  });

  it('falls back like formatPrice for missing values', () => {
    expect(formatDisplayPrice(null)).toBe('$0.00');
    expect(formatDisplayPrice('abc')).toBe('$0.00');
  });
});

describe('formatPrice (money flows keep two decimals)', () => {
  it('always shows cents by default', () => {
    expect(formatPrice('265000.00')).toBe('$265,000.00');
    expect(formatPrice(2650)).toBe('$2,650.00');
  });
});
