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

/** Static markup in a detached element, for querying the SVG. */
function dom(node) {
  const el = document.createElement('div');
  el.innerHTML = renderToStaticMarkup(node);
  return el;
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
  it('front: bank, chip, grouped number, holder and expiry; back: stripe, signature strip, CVV box and demo note', () => {
    const html = renderToStaticMarkup(<DemoCard {...CARD} />);
    for (const text of ['AUTOEDGE DEMO BANK', '9900 0112 3456 7891', 'ALI RAZA', '12/31', 'VALID THRU', 'CARD HOLDER',
      'DEMO CARD, NO REAL MONEY', '>407<', '>CVV<']) expect(html).toContain(text);
    expect(html).toContain('data-testid="magnetic-stripe"');
    expect(html).not.toMatch(/Flip card|PIN/);                   // no separate flip button, no PIN text
    expect(html.match(/<button/g)).toHaveLength(1);              // the card itself is the only control
    expect(html).not.toMatch(/#[0-9a-f]{3,6}\b|rgba?\(/i);        // token colours only
    expect(html).not.toMatch(/<img|\.png|\.jpg|visa|mastercard|amex/i); // no raster image, no card network mark
  });

  it('draws the approved mock-up exactly: 300 x 189 viewBox, rings, shield, monogram, band and lines on the right of both faces', () => {
    const face = dom(<DemoCard {...CARD} />);
    const front = face.querySelector('[data-face-art="front"]');
    const back = face.querySelector('[data-face-art="back"]');
    for (const svg of [front, back]) expect(svg.getAttribute('viewBox')).toBe('0 0 300 189');
    const pts = (svg, strip) => svg.querySelector(`[data-strip="${strip}"]`).getAttribute('points');
    expect(pts(front, 'band')).toBe('216,0 258,0 178,189 136,189');
    expect(pts(front, 'green')).toBe('206,0 212,0 132,189 126,189');
    expect(pts(front, 'white')).toBe('262,0 265,0 185,189 182,189');
    expect(pts(back, 'band')).toBe('246,0 288,0 208,189 166,189');
    expect(pts(back, 'green')).toBe('236,0 242,0 162,189 156,189');
    expect(back.querySelector('[data-strip="white"]')).toBeNull();                 // no white line on the back
    // Across the front stripe, left to right: green, red, white. The band is on the RIGHT of both faces.
    const left = (svg, strip) => Number(pts(svg, strip).split(' ')[0].split(',')[0]);
    expect(left(front, 'green') < left(front, 'band') && left(front, 'band') < left(front, 'white')).toBe(true);
    for (const svg of [front, back]) expect(left(svg, 'band')).toBeGreaterThan(150);
    // Colours and opacities from tokens.
    const fill = (svg, strip) => {
      const el = svg.querySelector(`[data-strip="${strip}"]`);
      return [el.getAttribute('fill'), el.getAttribute('fill-opacity')];
    };
    expect(fill(front, 'band')).toEqual(['var(--ae-accent)', '0.92']);
    expect(fill(front, 'green')).toEqual(['var(--ae-stripe)', '1']);
    expect(fill(front, 'white')).toEqual(['var(--ae-card-soft-white)', '0.6']);
    expect(fill(back, 'band')).toEqual(['var(--ae-accent)', '0.92']);
    // Rings, shield and monogram.
    const rings = (svg) => [...svg.querySelectorAll('[data-part="rings"] circle')]
      .map((c) => [c.getAttribute('cx'), c.getAttribute('cy'), c.getAttribute('r'), c.getAttribute('stroke-opacity')].join(' '));
    expect(rings(front)).toEqual(['242 94 120 0.05', '242 94 90 0.06', '242 94 60 0.07']);
    expect(rings(back)).toEqual(['60 126 130 0.05', '60 126 95 0.06']);
    expect(front.querySelector('[data-part="shield"]').getAttribute('d')).toBe('M242 38 L292 54 L292 108 Q292 144 242 166 Q192 144 192 108 L192 54 Z');
    expect(back.querySelector('[data-part="shield"]').getAttribute('d')).toBe('M60 68 L110 84 L110 138 Q110 174 60 196 Q10 174 10 138 L10 84 Z');
    for (const svg of [front, back]) {
      const shield = svg.querySelector('[data-part="shield"]');
      expect([shield.getAttribute('fill-opacity'), shield.getAttribute('stroke-opacity'), shield.getAttribute('stroke-width')]).toEqual(['0.04', '0.18', '1.2']);
    }
    const mono = front.querySelector('[data-part="monogram"]');
    expect([mono.textContent, mono.getAttribute('x'), mono.getAttribute('y'), mono.getAttribute('fill-opacity')]).toEqual(['AE', '242', '114', '0.14']);
    // Layers: base, rings, shield, band, then text on top.
    const order = [...front.querySelectorAll('[data-part]')].map((e) => e.dataset.part);
    expect(order.indexOf('base')).toBeLessThan(order.indexOf('rings'));
    expect(order.indexOf('rings')).toBeLessThan(order.indexOf('shield'));
    expect(order.indexOf('shield')).toBeLessThan(order.indexOf('band'));
    expect(order.indexOf('band')).toBeLessThan(order.indexOf('number'));
    // Text, chip, stripe and CVV box positions.
    const at = (el) => [el.getAttribute('x'), el.getAttribute('y')].join(',');
    expect(at(front.querySelector('[data-part="number"]'))).toBe('18,116');
    expect(at(front.querySelector('[data-part="holder"]'))).toBe('18,160');
    expect(at(front.querySelector('[data-part="expiry"]'))).toBe('210,160');
    expect(at(front.querySelector('[data-part="label-expiry"]'))).toBe('210,146');
    const chip = front.querySelector('[data-part="chip"] rect');
    expect(['x', 'y', 'width', 'height', 'fill'].map((a) => chip.getAttribute(a))).toEqual(['18', '44', '38', '28', 'var(--ae-card-chip)']);
    const stripe = back.querySelector('[data-testid="magnetic-stripe"]');
    expect(['y', 'height', 'fill'].map((a) => stripe.getAttribute(a))).toEqual(['24', '36', 'var(--ae-card-magstripe)']);
    expect(['x', 'y', 'width', 'height'].map((a) => back.querySelector('[data-part="cvv-box"]').getAttribute(a))).toEqual(['180', '74', '70', '40']);
    expect(back.querySelector('[data-testid="card-cvv"]').getAttribute('fill')).toBe('var(--ae-ink)');
  });

  it('states: active, frozen (slate base, grey band and chip, Frozen label) and expired (muted, Expired label)', () => {
    const base = (el) => el.querySelector('[data-face-art="front"] [data-part="base"]').getAttribute('fill');
    const band = (el) => el.querySelector('[data-face-art="front"] [data-strip="band"]');
    const active = dom(<DemoCard {...CARD} />);
    expect(active.querySelector('button').dataset.state).toBe('active');
    expect(base(active)).toBe('var(--ae-night)');
    expect(active.querySelector('[data-part="state-label"]')).toBeNull();
    const frozen = dom(<DemoCard {...CARD} status="Frozen" />);
    expect(frozen.querySelector('button').dataset.state).toBe('frozen');
    expect(base(frozen)).toBe('var(--ae-card-slate-2)');
    expect(band(frozen).getAttribute('fill')).toBe('var(--ae-logo-silver)');                  // grey band
    expect(frozen.querySelector('[data-part="chip"] rect').getAttribute('fill')).toBe('var(--ae-logo-silver)');
    const labels = frozen.querySelectorAll('[data-label="Frozen"]');
    expect(labels).toHaveLength(2);                                                              // front and back
    for (const label of labels) {
      expect(label.textContent).toBe('FROZEN');
      expect(label.querySelector('path')).not.toBeNull();                                        // the snowflake
    }
    expect(labels[0].querySelector('rect').getAttribute('x')).toBe('64');                        // beside the chip
    const expired = dom(<DemoCard {...CARD} expired />);
    expect(expired.querySelector('button').dataset.state).toBe('expired');
    expect(Number(band(expired).getAttribute('fill-opacity'))).toBeLessThan(0.92);               // muted band
    expect(Number(expired.querySelector('[data-part="chip"]').getAttribute('opacity'))).toBeLessThan(1);
    expect(expired.querySelectorAll('[data-label="Expired"]')).toHaveLength(2);
  });

  it('text opacities: labels at 80% and the back bank name at 65% (owner, raised for contrast); the rest as the mock-up', () => {
    const card = dom(<DemoCard {...CARD} />);
    const opacity = (part) => card.querySelector(`[data-part="${part}"]`).getAttribute('fill-opacity');
    expect(opacity('label-holder')).toBe('0.8');                 // "CARD HOLDER", same small style as VALID THRU
    expect(opacity('label-expiry')).toBe('0.8');                 // "VALID THRU" (was 0.6)
    expect(opacity('back-bank')).toBe('0.65');                   // back "AUTOEDGE DEMO BANK" (was 0.5)
    const back = card.querySelector('[data-face-art="back"]');
    const demo = [...back.querySelectorAll('text')].find((t) => t.textContent === 'DEMO CARD, NO REAL MONEY');
    expect(demo.getAttribute('fill-opacity')).toBe('0.8');       // unchanged
    expect(opacity('monogram')).toBe('0.14');                    // unchanged: decorative watermark
    for (const state of [{ status: 'Frozen' }, { expired: true }]) {  // same style in every state and the compact card
      const other = dom(<DemoCard {...CARD} {...state} size="compact" />);
      expect(other.querySelector('[data-part="label-expiry"]').getAttribute('fill-opacity')).toBe('0.8');
      expect(other.querySelector('[data-part="back-bank"]').getAttribute('fill-opacity')).toBe('0.65');
    }
  });

  it('compact card in the payment forms uses the same artwork, scaled', () => {
    const full = dom(<DemoCard {...CARD} />);
    const compact = dom(<DemoCard {...CARD} size="compact" />);
    expect(compact.querySelector('div').className).toContain('max-w-[300px]');
    const art = (el) => [...el.querySelectorAll('svg[data-face-art]')].map((s) => s.innerHTML.replace(/id="[^"]+"|url\(#[^)]+\)/g, ''));
    expect(art(compact)).toEqual(art(full));
  });

  it('a long holder name is squeezed, and the expiry sits clear of the name and right of the band lines', () => {
    const holder = dom(<DemoCard {...CARD} holder="MUHAMMAD ABDULLAH KHAN" />).querySelector('[data-part="holder"]');
    expect([holder.getAttribute('textLength'), holder.getAttribute('lengthAdjust')]).toEqual(['104', 'spacingAndGlyphs']);
    expect(dom(<DemoCard {...CARD} />).querySelector('[data-part="holder"]').hasAttribute('textLength')).toBe(false);
    const front = dom(<DemoCard {...CARD} />).querySelector('[data-face-art="front"]');
    const expiryX = Number(front.querySelector('[data-part="expiry"]').getAttribute('x'));
    // A squeezed name ends by x 18 + 104 = 122: the gap to the expiry is clear (was 8 units at x 130).
    expect(expiryX - (18 + 104)).toBeGreaterThanOrEqual(80);
    // The thin white line's right edge at the label's top (y about 140) is 265 - 80 * 140 / 189 = 205.7: the label starts right of it.
    const [, [topRight]] = front.querySelector('[data-strip="white"]').getAttribute('points').split(' ').map((p) => p.split(',').map(Number));
    expect(expiryX).toBeGreaterThan(topRight - 80 * (140 / 189));
    expect(expiryX + 64).toBeLessThan(300 - 18);                                   // "VALID THRU" stays inside the card margin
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

  it('shows both Frozen and Expired labels and "CVV unavailable" when the CVV cannot be derived', () => {
    const html = renderToStaticMarkup(<DemoCard {...CARD} cvv={null} status="Frozen" expired />);
    expect(html).toContain('FROZEN');
    expect(html).toContain('EXPIRED');
    expect(html).toContain('CVV unavailable right now.');
  });
});
