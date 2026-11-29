// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { describe, expect, it } from 'vitest';
import { ariaSort, nextSort, pageWindow, rangeText, tableLayout, usesCardList } from './table';

describe('DataTable helpers', () => {
  it('toggles sort on the same column and starts ascending on a new one', () => {
    expect(nextSort({ key: 'price', direction: 'asc' }, 'price')).toEqual({ key: 'price', direction: 'desc' });
    expect(nextSort({ key: 'price', direction: 'desc' }, 'price')).toEqual({ key: 'price', direction: 'asc' });
    expect(nextSort({ key: 'price', direction: 'desc' }, 'make')).toEqual({ key: 'make', direction: 'asc' });
    expect(nextSort(null, 'make')).toEqual({ key: 'make', direction: 'asc' });
  });

  it('reports aria-sort for header cells', () => {
    expect(ariaSort({ key: 'make', direction: 'asc' }, 'make')).toBe('ascending');
    expect(ariaSort({ key: 'make', direction: 'desc' }, 'make')).toBe('descending');
    expect(ariaSort({ key: 'make', direction: 'asc' }, 'model')).toBe('none');
  });

  it('uses a card list only for tables with more than four visible columns', () => {
    expect(usesCardList([{}, {}, {}, {}])).toBe(false);
    expect(usesCardList([{}, {}, {}, {}, {}])).toBe(true);
    expect(usesCardList([{}, {}, {}, {}, { hidden: true }])).toBe(false);
  });

  it('describes the visible range', () => {
    expect(rangeText(1, 10, 22, 'vehicles')).toBe('Showing 1–10 of 22 vehicles');
    expect(rangeText(3, 10, 22, 'vehicles')).toBe('Showing 21–22 of 22 vehicles');
    expect(rangeText(1, 10, 0, 'vehicles')).toBe('No vehicles');
  });

  it('builds a page window centred on the current page', () => {
    expect(pageWindow(1, 3)).toEqual([1, 2, 3]);
    expect(pageWindow(5, 10)).toEqual([3, 4, 5, 6, 7]);
    expect(pageWindow(10, 10)).toEqual([6, 7, 8, 9, 10]);
  });

  it('chooses cards or table from the container width, and drops hide-when-narrow columns', () => {
    const cols = [{ key: 'a' }, { key: 'b' }, { key: 'c', hideNarrow: true }, { key: 'd' }, { key: 'e' }];
    expect(tableLayout(cols, 700).cards).toBe(true);
    expect(tableLayout(cols, 900).cols.map((c) => c.key)).toEqual(['a', 'b', 'd', 'e']);
    expect(tableLayout(cols, 1100).cols.map((c) => c.key)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(tableLayout(cols, 900, { minTableWidth: 1000 }).cards).toBe(true);
    expect(tableLayout(cols, 700, { minTableWidth: 1000 }).cols).toHaveLength(5);
    expect(tableLayout([{ key: 'a' }, { key: 'b' }], 300).cards).toBe(false);
  });
});
