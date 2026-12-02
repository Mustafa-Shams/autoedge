import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DIRECTIONS_URL, SHOWROOM } from '../../config/showroom';
import ShowroomMap, { AddressCard } from './ShowroomMap';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

describe('showroom map', () => {
  it('uses the verified Teen Talwar location and the demo address', () => {
    expect(SHOWROOM.address).toBe('Near Teen Talwar, Clifton, Karachi (demo)');
    expect(SHOWROOM.location.lat).toBeCloseTo(24.83382, 4);
    expect(SHOWROOM.location.lng).toBeCloseTo(67.03367, 4);
    expect(DIRECTIONS_URL).toBe('https://www.openstreetmap.org/directions?to=24.8338179%2C67.033666#map=17/24.8338179/67.033666');
  });

  it('renders a named, keyboard-focusable map with the demo note and a safe new-tab directions link', () => {
    const markup = renderToStaticMarkup(<ShowroomMap />);
    expect(markup).toMatch(/role="region" tabindex="0" aria-label="Map of the AutoEdge demo location: Near Teen Talwar, Clifton, Karachi \(demo\)\./);
    expect(markup).toContain('Demo location, not a real showroom');
    expect(markup).toContain('target="_blank" rel="noopener noreferrer"');
    expect(markup).toContain('Get directions<span class="sr-only"> (opens OpenStreetMap in a new tab)</span>');
    expect(markup).toContain('The map loads when it scrolls into view.');
  });

  it('falls back to an address card with the same note and link', () => {
    const markup = renderToStaticMarkup(<AddressCard />);
    expect(markup).toContain('Near Teen Talwar, Clifton, Karachi (demo)');
    expect(markup).toContain('Demo location, not a real showroom');
    expect(markup).toContain('rel="noopener noreferrer"');
  });

  it('no old placeholder address remains in the storefront', () => {
    const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? files(join(dir, e.name)) : /\.(jsx?|css)$/.test(e.name) ? [join(dir, e.name)] : []);
    const old = ['123 AutoEdge', 'Demo City'];
    const hits = files(SRC).filter((f) => !f.endsWith('ShowroomMap.test.jsx')
      && old.some((text) => readFileSync(f, 'utf8').includes(text)));
    expect(hits).toEqual([]);
  });
});
