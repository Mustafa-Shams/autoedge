// @vitest-environment jsdom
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
