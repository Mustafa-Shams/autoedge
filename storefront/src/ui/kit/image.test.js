// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { describe, expect, it } from 'vitest';
import { PRESETS, blurUrl, isCloudinary, photoAlt, presetSize, presetSrcSet, presetUrl } from './image';

const BASE = 'https://res.cloudinary.com/autoedge/image/upload/';
const CLOUD = `${BASE}v1712345678/autoedge/vehicles/chr_front.jpg`;
const tail = 'v1712345678/autoedge/vehicles/chr_front.jpg';

describe('presetUrl', () => {
  it('car photo boxes are 16:9 like the photos; only the hero phone crop and the tiles are 3:4', () => {
    expect(PRESETS.card.ratio).toEqual([16, 9]);
    expect(PRESETS.gallery.ratio).toEqual([16, 9]);
    expect(PRESETS.thumb.ratio).toEqual([16, 9]);
    expect(PRESETS.hero.ratio).toEqual([16, 9]);
    expect(PRESETS.heroMobile.ratio).toEqual([3, 4]);
    expect(PRESETS.tile.ratio).toEqual([3, 4]);
    expect(PRESETS.lightbox.crop).toBe(false);
  });

  it('crops every box preset to its ratio with subject-aware fill, format and quality', () => {
    expect(presetUrl(CLOUD, 'card', 640)).toBe(`${BASE}c_fill,g_auto,ar_16:9,w_640,f_auto,q_auto/${tail}`);
    expect(presetUrl(CLOUD, 'hero', 1920)).toBe(`${BASE}c_fill,g_auto,ar_16:9,w_1920,f_auto,q_auto/${tail}`);
    expect(presetUrl(CLOUD, 'heroMobile', 780)).toBe(`${BASE}c_fill,g_auto,ar_3:4,w_780,f_auto,q_auto/${tail}`);
    expect(presetUrl(CLOUD, 'tile', 600)).toBe(`${BASE}c_fill,g_auto,ar_3:4,w_600,f_auto,q_auto/${tail}`);
    expect(presetUrl(CLOUD, 'gallery', 1280)).toBe(`${BASE}c_fill,g_auto,ar_16:9,w_1280,f_auto,q_auto/${tail}`);
    expect(presetUrl(CLOUD, 'thumb', 160)).toBe(`${BASE}c_fill,g_auto,ar_16:9,w_160,f_auto,q_auto/${tail}`);
  });

  it('never crops the lightbox: c_limit keeps the whole photo', () => {
    const url = presetUrl(CLOUD, 'lightbox', 2400);
    expect(url).toBe(`${BASE}c_limit,w_2400,f_auto,q_auto/${tail}`);
    expect(url).not.toMatch(/c_fill|ar_|g_auto/);
  });

  it('builds the 1200x630 share image (og)', () => {
    expect(presetUrl(CLOUD, 'og')).toBe(`${BASE}c_fill,g_auto,w_1200,h_630,f_auto,q_auto/${tail}`);
  });

  it('defaults to the middle width and never serves the original or uses dpr_auto', () => {
    for (const name of Object.keys(PRESETS)) {
      const url = presetUrl(CLOUD, name);
      expect(url).not.toBe(CLOUD);
      expect(url).toMatch(/\/(c_fill|c_limit),[^/]*w_\d+[^/]*,f_auto,q_auto\//);
      expect(url).not.toContain('dpr_');
    }
    expect(presetUrl(CLOUD, 'card')).toContain(',w_640,');
  });

  it('returns other URLs unchanged (hotlinks, local files, empty values, video, http)', () => {
    for (const url of ['https://www.pakwheels.com/x/car.jpg', 'http://127.0.0.1:8099/car-1.jpg', '/images/car.jpg', '',
      null, undefined, 'https://example.com/image/upload/car.jpg', `${BASE.replace('image', 'video')}clip.mp4`,
      CLOUD.replace('https:', 'http:')]) {
      expect(presetUrl(url, 'card', 640)).toBe(url);
      expect(presetSrcSet(url, 'card')).toBeUndefined();
      expect(blurUrl(url, 'card')).toBeUndefined();
    }
  });

  it('never stacks a second transformation', () => {
    const sized = `${BASE}c_fill,w_300,h_200/v1/car.jpg`;
    expect(presetUrl(sized, 'card', 640)).toBe(sized);
    expect(presetUrl(presetUrl(CLOUD, 'card', 640), 'gallery', 1280)).toBe(presetUrl(CLOUD, 'card', 640));
  });

  it('rejects an unknown preset name', () => {
    expect(() => presetUrl(CLOUD, 'banner')).toThrow('Unknown image preset');
  });
});

describe('presetSrcSet', () => {
  it('lists one URL per preset width', () => {
    expect(presetSrcSet(CLOUD, 'card')).toBe([400, 640, 960]
      .map((w) => `${BASE}c_fill,g_auto,ar_16:9,w_${w},f_auto,q_auto/${tail} ${w}w`).join(', '));
    expect(presetSrcSet(CLOUD, 'gallery').split(', ').map((s) => s.split(' ')[1])).toEqual(['640w', '960w', '1280w', '1600w']);
    expect(presetSrcSet(CLOUD, 'thumb').split(', ').map((s) => s.split(' ')[1])).toEqual(['160w', '320w', '480w']);
    expect(presetSrcSet(CLOUD, 'lightbox').split(', ').map((s) => s.split(' ')[1])).toEqual(['1200w', '1800w', '2400w']);
    expect(presetSrcSet(CLOUD, 'heroMobile')).toContain('ar_3:4,w_480');
  });
});

describe('blurUrl, presetSize, isCloudinary, photoAlt', () => {
  it('blur placeholder has the same crop, 32px wide, low quality', () => {
    expect(blurUrl(CLOUD, 'card')).toBe(`${BASE}c_fill,g_auto,ar_16:9,w_32,q_auto:low,e_blur:1000,f_auto/${tail}`);
    expect(blurUrl(CLOUD, 'lightbox')).toBeUndefined();
  });

  it('width and height follow the box ratio (no layout shift)', () => {
    expect(presetSize('card')).toEqual({ width: 640, height: 360 });
    expect(presetSize('gallery')).toEqual({ width: 960, height: 540 });
    expect(presetSize('thumb')).toEqual({ width: 320, height: 180 });
    expect(presetSize('hero')).toEqual({ width: 1920, height: 1080 });
    expect(presetSize('heroMobile')).toEqual({ width: 780, height: 1040 });
    expect(presetSize('og')).toEqual({ width: 1200, height: 630 });
  });

  it('recognises only https Cloudinary image uploads', () => {
    expect(isCloudinary(CLOUD)).toBe(true);
    expect(isCloudinary('https://evil.example/res.cloudinary.com/image/upload/x.jpg')).toBe(false);
  });

  it('alt text comes from the vehicle and the photo position', () => {
    expect(photoAlt('2018 Toyota C-HR')).toBe('2018 Toyota C-HR, main photo');
    expect(photoAlt('2018 Toyota C-HR', 0, 5)).toBe('2018 Toyota C-HR, main photo');
    expect(photoAlt('2018 Toyota C-HR', 1, 5)).toBe('2018 Toyota C-HR, photo 2 of 5');
    expect(photoAlt('')).toBe('Car, main photo');
  });
});
