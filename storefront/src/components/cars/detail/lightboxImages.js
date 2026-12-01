import { photoAlt, presetSrcSet, presetUrl } from '../../../ui/kit';

/** Lightbox photos: the uncropped "lightbox" preset (c_limit), so the zoom always shows the whole photo. */
export function lightboxImages(images, vehicleName) {
  return images.map((img, i) => ({
    src: presetUrl(img.image_url, 'lightbox', 2400),
    srcSet: presetSrcSet(img.image_url, 'lightbox'),
    alt: photoAlt(vehicleName, i, images.length),
  }));
}
