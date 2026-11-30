// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { describe, expect, it } from 'vitest';
import { createDialogStack } from './dialogStack';

describe('dialog stack', () => {
  it('only the newest dialog is on top', () => {
    const stack = createDialogStack();
    stack.push('form');
    expect(stack.isTop('form')).toBe(true);
    stack.push('confirm');
    expect(stack.isTop('form')).toBe(false);
    expect(stack.isTop('confirm')).toBe(true);
    stack.remove('confirm');
    expect(stack.isTop('form')).toBe(true);
  });

  it('ignores duplicates and unknown ids', () => {
    const stack = createDialogStack();
    stack.push('a'); stack.push('a');
    expect(stack.size).toBe(1);
    stack.remove('missing');
    expect(stack.size).toBe(1);
    stack.remove('a');
    expect(stack.isTop('a')).toBe(false);
    expect(stack.size).toBe(0);
  });
});
