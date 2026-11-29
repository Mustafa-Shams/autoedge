// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { describe, expect, it } from 'vitest';
import { ariaSort, nextSort, pageSlice, pageWindow, rangeText, visibleColumns } from './table';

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

  it('keeps only visible columns (table vs cards is a CSS rule)', () => {
    expect(visibleColumns([{ key: 'a' }, { key: 'b', hidden: true }, { key: 'c', hideNarrow: true }]).map((c) => c.key)).toEqual(['a', 'c']);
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

  it('pages in the browser when the endpoint has no total', () => {
    const rows = Array.from({ length: 25 }, (_, i) => i + 1);
    expect(pageSlice(rows, 2, 10)).toEqual({ rows: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20], pages: 3, page: 2, total: 25 });
    expect(pageSlice(rows, 3, 10).rows).toEqual([21, 22, 23, 24, 25]);
    expect(pageSlice(rows, 9, 10).page).toBe(3);
    expect(pageSlice([], 1, 10)).toEqual({ rows: [], pages: 1, page: 1, total: 0 });
  });
});
