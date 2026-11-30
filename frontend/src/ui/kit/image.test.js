// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { describe, expect, it } from 'vitest';
import { cloudImage, cloudSrcSet } from './image';

const CLOUD = 'https://res.cloudinary.com/demo/image/upload/v1712345678/autoedge/cars/camry_2023.jpg';

describe('cloudImage', () => {
  it('inserts format, quality and width after /upload/ for Cloudinary URLs', () => {
    expect(cloudImage(CLOUD, 800)).toBe('https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800/v1712345678/autoedge/cars/camry_2023.jpg');
    expect(cloudImage('https://res.cloudinary.com/demo/image/upload/sample.jpg', 399.6))
      .toBe('https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_400/sample.jpg');
  });

  it('returns any other URL unchanged', () => {
    expect(cloudImage('http://127.0.0.1:8099/car-1.jpg', 800)).toBe('http://127.0.0.1:8099/car-1.jpg');
    expect(cloudImage('https://example.com/image/upload/car.jpg', 800)).toBe('https://example.com/image/upload/car.jpg');
    expect(cloudImage('https://res.cloudinary.com/demo/video/upload/clip.mp4', 800)).toBe('https://res.cloudinary.com/demo/video/upload/clip.mp4');
    expect(cloudImage('/images/car.jpg', 800)).toBe('/images/car.jpg');
    expect(cloudImage('', 800)).toBe('');
    expect(cloudImage(null, 800)).toBe(null);
    expect(cloudImage(undefined, 800)).toBe(undefined);
  });

  it('leaves already-transformed URLs unchanged', () => {
    const sized = 'https://res.cloudinary.com/demo/image/upload/c_fill,w_300,h_200/v1/car.jpg';
    expect(cloudImage(sized, 800)).toBe(sized);
    const ours = cloudImage(CLOUD, 800);
    expect(cloudImage(ours, 1200)).toBe(ours);
    const quality = 'https://res.cloudinary.com/demo/image/upload/q_auto:good/car.jpg';
    expect(cloudImage(quality, 800)).toBe(quality);
  });

  it('ignores a missing or invalid width', () => {
    expect(cloudImage(CLOUD)).toBe(CLOUD);
    expect(cloudImage(CLOUD, 0)).toBe(CLOUD);
    expect(cloudImage(CLOUD, 'wide')).toBe(CLOUD);
  });
});

describe('cloudSrcSet', () => {
  it('lists one sized URL per width for Cloudinary', () => {
    expect(cloudSrcSet(CLOUD, [400, 800])).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_400/v1712345678/autoedge/cars/camry_2023.jpg 400w, '
      + 'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800/v1712345678/autoedge/cars/camry_2023.jpg 800w',
    );
  });

  it('is undefined for other or already-transformed URLs', () => {
    expect(cloudSrcSet('http://127.0.0.1:8099/car-1.jpg', [400, 800])).toBeUndefined();
    expect(cloudSrcSet('https://res.cloudinary.com/demo/image/upload/w_300/car.jpg', [400, 800])).toBeUndefined();
  });
});
