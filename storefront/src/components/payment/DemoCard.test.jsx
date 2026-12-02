// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DemoCard } from '../../ui/kit';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const CARD = { number: '9900 0112 3456 7891', holder: 'ALI RAZA', expiry: '12/31', cvv: '407' };
let root;
let container;

function mount(props = {}) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root.render(<DemoCard {...CARD} {...props} />));
  return container.querySelector('button');
}

function key(button, type, value) {
  act(() => { button.dispatchEvent(new KeyboardEvent(type, { key: value, bubbles: true, cancelable: true })); });
}

afterEach(() => {
  if (root) act(() => root.unmount());
  container?.remove();
  root = null;
  vi.unstubAllGlobals();
});

describe('DemoCard', () => {
  it('front shows chip, bank, grouped number, holder and expiry; back shows stripe, CVV and the demo note', () => {
    const html = renderToStaticMarkup(<DemoCard {...CARD} />);
    for (const text of ['AutoEdge Demo Bank', '9900 0112 3456 7891', 'ALI RAZA', '12/31', 'Valid thru', 'Card holder',
      'Demo card, no real money', '>407<']) expect(html).toContain(text);
    expect(html).toContain('data-testid="magnetic-stripe"');
    expect(html).not.toMatch(/Flip card|PIN/);                   // no separate flip button, no PIN text
    expect(html.match(/<button/g)).toHaveLength(1);              // the card itself is the only control
    expect(html).not.toMatch(/#[0-9a-f]{3,6}\b|rgba?\(/i);        // token classes only
  });

  it('one design on both faces: slanted red band with green and white lines, shield and ring watermark (SVG, tokens)', () => {
    const html = renderToStaticMarkup(<DemoCard {...CARD} />);
    const face = (side) => html.slice(html.indexOf(`data-side="${side}"`), side === 'front' ? html.indexOf('data-side="back"') : undefined);
    for (const side of ['front', 'back']) {
      const markup = face(side);
      expect(markup).toContain('data-part="watermark"');
      expect(markup).toMatch(/<circle/);                                           // concentric rings
      expect(markup).toMatch(/<path fill="var\(--ae-card-soft-white\)"/);        // the shield
      expect(markup).toContain('data-part="band"');
      for (const [strip, colour] of [['band', 'accent'], ['white', 'card-soft-white'], ['green', 'stripe']]) {
        expect(markup).toContain(`data-strip="${strip}" fill="var(--ae-${colour})"`);
      }
    }
    // Front band on the right, back band on the left; both lean like "\" by tan(30°) x 63 = 36.4 (the buttons' slant).
    const points = (side, strip) => face(side).match(new RegExp(`data-strip="${strip}"[^>]*points="([^"]+)"`))[1]
      .split(' ').map((p) => p.split(',').map(Number));
    const front = points('front', 'band');
    const back = points('back', 'band');
    expect(front[0][0]).toBeGreaterThan(50);                                         // starts right of the middle
    expect(back[1][0]).toBeLessThan(10);                                             // ends near the left edge
    for (const shape of [front, back]) expect(shape[3][0] - shape[0][0]).toBeCloseTo(36.4, 5);
    // Green, white, red in flag order on the front (left to right).
    const [green, white] = [points('front', 'green')[0][0], points('front', 'white')[0][0]];
    expect(green < white && white < front[0][0]).toBe(true);
    // Chip in the token gold; no raster image, no card network name or logo.
    expect(html).toContain('from-card-chip to-card-chip-dark');
    expect(html).not.toMatch(/<img|\.png|\.jpg|visa|mastercard|amex/i);
    expect(html).toContain('bg-card-magstripe');
  });

  it('states: active, frozen (slate, grey band, Frozen label) and expired (muted, Expired label)', () => {
    const state = (props) => renderToStaticMarkup(<DemoCard {...CARD} {...props} />);
    const active = state({});
    expect(active).toContain('data-state="active"');
    expect(active).toContain('from-night-2 to-night');
    expect(active).not.toContain('data-part="state-label"');
    const frozen = state({ status: 'Frozen' });
    expect(frozen).toContain('data-state="frozen"');
    expect(frozen).toContain('from-card-slate to-card-slate-2');
    expect(frozen.match(/data-part="state-label"[^>]*>(?:<svg[\s\S]*?<\/svg>)?Frozen</g)).toHaveLength(2); // front and back
    const expired = state({ expired: true });
    expect(expired).toContain('data-state="expired"');
    expect(expired).toMatch(/data-part="state-label"[^>]*>Expired</);
    // The state colours of the band and chip come from base.css (grey / muted), keyed on data-state.
    const css = readFileSync(resolve(process.cwd(), 'src/styles/ae-base.css'), 'utf-8');
    expect(css).toMatch(/\[data-state="frozen"\] \.ae-cardart-band \{ filter: grayscale\(1\)/);
    expect(css).toMatch(/\[data-state="expired"\] \.ae-cardart-band \{ filter: saturate/);
  });

  it('keeps the number, name and expiry on the dark side (the layout leaves the band its room)', () => {
    const html = renderToStaticMarkup(<DemoCard {...CARD} size="compact" />);
    expect(html).toMatch(/data-part="number" class="[^"]*self-start/);            // box hugs the text
    expect(html).toMatch(/class="flex max-w-\[80%\] items-end gap-5"/);          // name and expiry row
    expect(html).toMatch(/whitespace-nowrap text-\[9px\][^"]*">Card holder/);
  });

  it('flips on click and announces the side to screen readers', () => {
    const button = mount();
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.getAttribute('aria-label')).toContain('ending 7891');
    expect(button.getAttribute('aria-label')).toContain('Showing the front');
    act(() => button.click());
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.getAttribute('aria-label')).toContain('Showing the back with the CVV');
    const live = container.querySelector('[aria-live="polite"]');
    expect(live.textContent).toBe('Card back. CVV 4 0 7.');
    act(() => button.click());
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(live.textContent).toBe('Card front.');
  });

  it('flips once with Enter (key down) and once with Space (key up) from the keyboard', () => {
    const button = mount();
    button.focus();
    key(button, 'keydown', 'Enter');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    key(button, 'keydown', ' ');                                 // Space only flips when released
    expect(button.getAttribute('aria-pressed')).toBe('true');
    key(button, 'keyup', ' ');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    key(button, 'keydown', 'a');
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });

  it('turns in 3D normally and crossfades when the user prefers reduced motion', () => {
    let button = mount();
    expect(button.dataset.motion).toBe('turn');
    expect(button.className).toContain('ae-card3d');
    expect(button.className).not.toContain('ae-card3d--fade');
    act(() => root.unmount());
    container.remove();
    vi.stubGlobal('matchMedia', (query) => ({
      matches: query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {},
    }));
    button = mount();
    expect(button.dataset.motion).toBe('fade');
    expect(button.className).toContain('ae-card3d--fade');
  });

  it('shows Frozen and Expired badges and "CVV unavailable" when the CVV cannot be derived', () => {
    const html = renderToStaticMarkup(<DemoCard {...CARD} cvv={null} status="Frozen" expired />);
    expect(html).toContain('>Frozen<');
    expect(html).toContain('>Expired<');
    expect(html).toContain('CVV unavailable right now.');
  });
});
