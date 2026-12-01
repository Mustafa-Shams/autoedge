import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CompareBar from './CompareBar';
import { compareBarText, compareBarVisible, detailCarId } from './compareBarRules';

function renderAt(path, ids) {
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(ids), setItem: () => {} });
  return renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><CompareBar /></MemoryRouter>);
}

afterEach(() => vi.unstubAllGlobals());

describe('compare bar visibility (owner decision A)', () => {
  it('shows only on the cars list, a car page and the compare page', () => {
    for (const path of ['/cars', '/cars/', '/cars/12', '/compare']) expect(compareBarVisible(path)).toBe(true);
    for (const path of ['/', '/account', '/account/wishlist', '/login', '/signup', '/forgot-password', '/reset-password',
      '/service', '/contact', '/about', '/emi-calculator', '/trade-in', '/cars/12/extra', '/carsx', '/account/deals/3']) {
      expect(compareBarVisible(path)).toBe(false);
    }
  });

  it('renders on allowed pages with a selection, never elsewhere', () => {
    expect(renderAt('/cars', [4, 7])).toContain('id="compare-bar"');
    expect(renderAt('/compare', [4, 7])).toContain('id="compare-bar"');
    expect(renderAt('/', [4, 7])).toBe('');
    expect(renderAt('/account', [4, 7])).toBe('');
    expect(renderAt('/contact', [4])).toBe('');
    expect(renderAt('/cars', [])).toBe('');
  });

  it('pads the page by the measured bar height', () => {
    expect(renderAt('/cars', [4])).toContain('height:var(--ae-compare-bar-h, 6rem)');
  });

  it('does not offer "Compare now" on the compare page itself', () => {
    expect(renderAt('/cars', [4, 7])).toContain('Compare now');
    expect(renderAt('/compare', [4, 7])).not.toContain('Compare now');
  });
});

describe('compare bar text on a selected car\'s own page (owner decision C)', () => {
  it('reads the car id from a detail path only', () => {
    expect(detailCarId('/cars/12')).toBe(12);
    expect(detailCarId('/cars')).toBeNull();
    expect(detailCarId('/compare')).toBeNull();
  });

  it('does not repeat "1 car selected" for the car whose page is open', () => {
    expect(compareBarText([12], 12)).toEqual({ title: 'Choose another car to compare', hint: 'This car is already in your comparison' });
    expect(compareBarText(['12', 5], 12).title).toBe('This car and 1 other car selected');
    expect(compareBarText([12, 5, 9], 12).hint).toBe('That is the most you can compare at once');
    expect(renderAt('/cars/12', [12])).not.toContain('1 car selected');
    expect(renderAt('/cars/12', [12])).toContain('Choose another car to compare');
  });

  it('keeps the usual text elsewhere', () => {
    expect(compareBarText([5])).toEqual({ title: '1 car selected', hint: 'Select 1 more to compare' });
    expect(compareBarText([5], 12).title).toBe('1 car selected');
    expect(compareBarText([5, 6]).hint).toBe('You can add 1 more car');
    expect(compareBarText([5, 6, 7]).title).toBe('3 cars selected');
  });
});
