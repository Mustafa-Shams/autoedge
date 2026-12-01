import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import HeroSlider from './HeroSlider';

const slides = [1, 2, 3].map((id) => ({ id, make: 'Toyota', model: `Model ${id}`, imageUrl: '', alt: '', href: `/cars/${id}`, strap: '' }));
const html = (list) => renderToStaticMarkup(<MemoryRouter><HeroSlider slides={list} /></MemoryRouter>);

describe('home hero controls (WCAG 2.2.2)', () => {
  it('the Pause button is the first control in the hero and in tab order', () => {
    const markup = html(slides);
    const firstButton = markup.match(/<button[^>]*>/)[0];
    expect(firstButton).toContain('Pause slideshow');
  });

  it('sits in the bottom control row with the slide dots, never at the top under the sticky header', () => {
    const markup = html(slides);
    const row = markup.slice(markup.indexOf('ae-hero-controls'));
    expect(markup).toContain('ae-hero-controls absolute bottom-6');
    expect(row.indexOf('Pause slideshow')).toBeLessThan(row.indexOf('Choose slide'));
    expect(markup).not.toMatch(/absolute right-4 top-4[^"]*"[^>]*>\s*<[^>]*Pause/);
  });

  it('keeps every slide dot and the desktop arrows reachable as real buttons', () => {
    const markup = html(slides);
    expect(markup.match(/aria-label="Slide \d: /g)).toHaveLength(3);
    expect(markup).toContain('aria-label="Previous slide"');
    expect(markup).toContain('aria-label="Next slide"');
  });

  it('shows no slideshow controls for a single slide', () => {
    expect(html(slides.slice(0, 1))).not.toContain('Pause slideshow');
  });
});
