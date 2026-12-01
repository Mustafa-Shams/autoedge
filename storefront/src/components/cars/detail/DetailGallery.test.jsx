import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import DetailGallery from './DetailGallery';
import { lightboxImages } from './lightboxImages';

const CLOUD = (name) => `https://res.cloudinary.com/autoedge/image/upload/v1/autoedge/vehicles/${name}.jpg`;
const photos = [{ image_id: 1, image_url: CLOUD('front') }, { image_id: 2, image_url: CLOUD('side') },
  { image_id: 3, image_url: 'https://www.pakwheels.com/x/rear.jpg' }];

describe('car detail gallery', () => {
  it('the lightbox uses the uncropped preset for every photo', () => {
    const images = lightboxImages(photos, '2018 Toyota C-HR');
    expect(images[0].src).toContain('/c_limit,w_2400,f_auto,q_auto/');
    expect(images[1].srcSet).toContain('c_limit,w_1800');
    for (const image of images) expect(`${image.src} ${image.srcSet || ''}`).not.toMatch(/c_fill|ar_\d/);
    expect(images[2].src).toBe('https://www.pakwheels.com/x/rear.jpg'); // hotlink shown as it is
    expect(images.map((i) => i.alt)).toEqual(['2018 Toyota C-HR, main photo', '2018 Toyota C-HR, photo 2 of 3',
      '2018 Toyota C-HR, photo 3 of 3']);
  });

  it('main photos use the 16:9 gallery crop and thumbnails the 16:9 thumb crop, in the same order', () => {
    const markup = renderToStaticMarkup(<DetailGallery images={photos} vehicleName="2018 Toyota C-HR" />);
    const mains = [...markup.matchAll(/ src="[^"]*ar_16:9,w_960,f_auto,q_auto\/v1\/autoedge\/vehicles\/(\w+)\.jpg"/g)].map((m) => m[1]);
    const thumbs = [...markup.matchAll(/ src="[^"]*ar_16:9,w_320,f_auto,q_auto\/v1\/autoedge\/vehicles\/(\w+)\.jpg"/g)].map((m) => m[1]);
    expect(mains).toEqual(['front', 'side']);
    expect(thumbs).toEqual(['front', 'side']);
    expect(markup).toContain('alt="2018 Toyota C-HR, main photo"');
  });

  it('a car without photos shows the new-UI placeholder, never a broken image', () => {
    const markup = renderToStaticMarkup(<DetailGallery images={[]} vehicleName="2018 Toyota C-HR" />);
    expect(markup).not.toContain('<img');
    expect(markup).toContain('No photo yet');
  });
});
