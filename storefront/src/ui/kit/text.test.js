// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { describe, expect, it } from 'vitest';
import { countText, ratingText, showingText, stageStates } from './text';

describe('showingText', () => {
  it('formats and clamps', () => {
    expect(showingText(12, 40)).toBe('Showing 12 out of 40 cars');
    expect(showingText(60, 40, 'vehicles')).toBe('Showing 40 out of 40 vehicles');
    expect(showingText(-1, 0)).toBe('Showing 0 out of 0 cars');
  });
});

describe('stageStates', () => {
  const steps = ['Shopping', 'Reserved', 'Awaiting pickup', 'Collected'];
  it('marks done, current and upcoming steps', () => {
    expect(stageStates(steps, 'Awaiting pickup').map((s) => s.status)).toEqual(['done', 'done', 'current', 'upcoming']);
  });
  it('treats an off-path stage as all upcoming', () => {
    expect(stageStates(steps, 'Cancelled').map((s) => s.status)).toEqual(['upcoming', 'upcoming', 'upcoming', 'upcoming']);
  });
});

describe('countText', () => {
  it('counts characters against a maximum', () => {
    expect(countText('hello', 150)).toBe('5/150');
    expect(countText('', 150)).toBe('0/150');
    expect(countText(null, 10)).toBe('0/10');
    expect(countText('  hi  ', 150, { trim: true })).toBe('2/150');
    expect(countText('abc')).toBe('3');
  });
});

describe('ratingText', () => {
  it('names the rating', () => {
    expect(ratingText(4)).toBe('4 out of 5 stars');
    expect(ratingText('1')).toBe('1 out of 5 stars');
    expect(ratingText(0)).toBe('No rating selected');
    expect(ratingText(undefined)).toBe('No rating selected');
  });
});
