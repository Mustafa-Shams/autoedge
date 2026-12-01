// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import CarImage from './CarImage';

const CLOUD = 'https://res.cloudinary.com/autoedge/image/upload/v1/autoedge/vehicles/chr.jpg';
const html = (props) => renderToStaticMarkup(<CarImage className="aspect-video w-full" {...props} />);

describe('CarImage', () => {
  it('shows the new-UI placeholder with "No photo yet" and no <img> when there is no photo', () => {
    const markup = html({ src: '' });
    expect(markup).not.toContain('<img');
    expect(markup).toContain('No photo yet');
    expect(markup).toContain('from-night-2');
    expect(html({ src: null, markHeight: 28 })).not.toContain('No photo yet'); // tiny chips: shield only
    expect(html({ src: null, emptyLabel: false })).not.toContain('No photo yet');
  });

  it('crops a Cloudinary photo to the preset, with srcset, sizes, size attributes, lazy loading and a blur', () => {
    const markup = html({ src: CLOUD, preset: 'card', alt: '2018 Toyota C-HR, main photo' });
    expect(markup).toContain('c_fill,g_auto,ar_16:9,w_640,f_auto,q_auto/v1/autoedge/vehicles/chr.jpg');
    expect(markup).toMatch(/srcSet="[^"]*w_400[^"]*400w, [^"]*w_640[^"]*640w, [^"]*w_960[^"]*960w"/);
    expect(markup).toContain('width="640"');
    expect(markup).toContain('height="360"');
    expect(markup).toContain('loading="lazy"');
    expect(markup).toContain('e_blur:1000');
    expect(markup).toContain('object-cover');
    expect(markup).toContain('alt="2018 Toyota C-HR, main photo"');
  });

  it('loads the first visible photo eagerly', () => {
    const markup = html({ src: CLOUD, preset: 'gallery', priority: true });
    expect(markup).toContain('loading="eager"');
    expect(markup).toContain('fetchPriority="high"');
  });

  it('shows a hotlinked photo unchanged, cropped by the box, on the neutral background', () => {
    const url = 'https://www.pakwheels.com/x/car.jpg';
    const markup = html({ src: url, preset: 'card' });
    expect(markup).toContain(`src="${url}"`);
    expect(markup).not.toContain('srcSet');
    expect(markup).not.toContain('background-image');
    expect(markup).toContain('object-cover');
  });

  it('switches to the 3:4 crop below 640px for the hero', () => {
    const markup = html({ src: CLOUD, preset: 'hero', mobilePreset: 'heroMobile', fill: true });
    expect(markup).toContain('<picture>');
    expect(markup).toMatch(/<source media="\(max-width: 639px\)" srcSet="[^"]*ar_3:4,w_480/);
    expect(markup).toContain('ar_16:9,w_1920');
  });
});
