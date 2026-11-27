// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { describe, expect, it } from 'vitest';
import { showingText, stageStates } from './text';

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
