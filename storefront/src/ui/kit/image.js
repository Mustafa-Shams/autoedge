// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/*
 * Listing photo delivery (docs/IMAGE_PIPELINE.md), pure and shared by the storefront and the staff portal.
 *
 * Every photo is shown through a named PRESET. For a Cloudinary upload URL ("https://res.cloudinary.com/<cloud>/image/
 * upload/...") the preset becomes a delivery transformation inserted after "/upload/":
 *   cropped presets:  c_fill,g_auto,ar_<w>:<h>,w_<width>,f_auto,q_auto   (fills the box, subject kept in frame)
 *   lightbox:         c_limit,w_<width>,f_auto,q_auto                    (NEVER cropped: the whole photo)
 * so the stored original is never served. dpr_auto is deliberately not used: srcset already lets the browser pick the
 * right width for its screen density, and dpr_auto would only multiply the derived images Cloudinary makes.
 * Any other URL (an older hotlink, a local file) is returned unchanged: the CSS box still crops it with object-fit.
 * A URL that already carries a transformation is also returned unchanged, so transformations never stack.
 */
const UPLOAD = '/image/upload/';
// One Cloudinary transformation component, e.g. "w_800", "c_fill", "f_auto", "q_auto:good", "ar_4:3".
const STEP = /^[a-z]{1,3}_[^,/]+$/;

// Car photos are taken 16:9 (owner, 2026-12-01), so every car photo box is 16:9 and the CDN crop only trims the
// margins. The home hero keeps 16:9 with a 3:4 phone crop, the body-type tiles stay 3:4, the lightbox is never cropped.
export const PRESETS = {
  hero: { ratio: [16, 9], widths: [1280, 1920, 2560], sizes: '100vw' },
  heroMobile: { ratio: [3, 4], widths: [480, 780, 1170], sizes: '100vw' },
  tile: { ratio: [3, 4], widths: [400, 600, 800], sizes: '(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw' },
  card: { ratio: [16, 9], widths: [400, 640, 960], sizes: '(min-width: 1536px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw' },
  gallery: { ratio: [16, 9], widths: [640, 960, 1280, 1600], sizes: '(min-width: 1024px) 60vw, 100vw' },
  thumb: { ratio: [16, 9], widths: [160, 320, 480], sizes: '112px' },
  lightbox: { crop: false, widths: [1200, 1800, 2400], sizes: '100vw' },
  // Share image (1200 x 630). Built and tested but not used: the storefront has no per-car page meta for crawlers.
  og: { ratio: [1200, 630], widths: [1200], fixedHeight: 630, sizes: '1200px' },
};

/** Breakpoint where the hero switches from heroMobile (3:4) to hero (16:9). */
export const HERO_MOBILE_MEDIA = '(max-width: 639px)';

export function isCloudinary(url) {
  if (typeof url !== 'string' || !url.includes(UPLOAD)) return false;
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'https:' && (hostname === 'res.cloudinary.com' || hostname.endsWith('.cloudinary.com'));
  } catch {
    return false;
  }
}

function hasTransformation(rest) {
  const first = rest.split('/')[0];
  return first.split(',').every((part) => STEP.test(part));
}

/** Untransformed Cloudinary original, or null when the URL cannot be transformed. */
function original(url) {
  if (!isCloudinary(url)) return null;
  const at = url.indexOf(UPLOAD) + UPLOAD.length;
  if (hasTransformation(url.slice(at))) return null;
  return [url.slice(0, at), url.slice(at)];
}

function preset(name) {
  const p = PRESETS[name];
  if (!p) throw new Error(`Unknown image preset "${name}"`);
  return p;
}

function steps(p, width, extra = '') {
  if (p.crop === false) return `c_limit,w_${width},f_auto,q_auto${extra}`;
  if (p.fixedHeight) return `c_fill,g_auto,w_${width},h_${p.fixedHeight},f_auto,q_auto${extra}`;
  return `c_fill,g_auto,ar_${p.ratio[0]}:${p.ratio[1]},w_${width},f_auto,q_auto${extra}`;
}

/** URL of the photo for a preset at one width (default: the preset's middle width). */
export function presetUrl(url, name, width) {
  const p = preset(name);
  const parts = original(url);
  if (!parts) return url;
  const w = Math.round(Number(width ?? p.widths[Math.floor((p.widths.length - 1) / 2)]));
  if (!Number.isFinite(w) || w <= 0) return url;
  return `${parts[0]}${steps(p, w)}/${parts[1]}`;
}

/** srcset for a preset; undefined for a URL that cannot be transformed (the plain src is used). */
export function presetSrcSet(url, name) {
  const p = preset(name);
  if (!original(url)) return undefined;
  return p.widths.map((w) => `${presetUrl(url, name, w)} ${w}w`).join(', ');
}

/** Tiny blurred copy (same crop) painted behind the photo while it loads; undefined for other URLs. */
export function blurUrl(url, name) {
  const p = preset(name);
  const parts = original(url);
  if (!parts || p.crop === false) return undefined;
  const crop = p.fixedHeight ? `c_fill,g_auto,w_32,h_${Math.round((32 * p.fixedHeight) / p.widths[0])}`
    : `c_fill,g_auto,ar_${p.ratio[0]}:${p.ratio[1]},w_32`;
  return `${parts[0]}${crop},q_auto:low,e_blur:1000,f_auto/${parts[1]}`;
}

/** Intrinsic width/height for the <img> attributes (prevents layout shift). */
export function presetSize(name, width) {
  const p = preset(name);
  const w = width ?? p.widths[Math.floor((p.widths.length - 1) / 2)];
  if (p.crop === false) return { width: w, height: Math.round((w * 3) / 4) };
  return { width: w, height: Math.round((w * p.ratio[1]) / p.ratio[0]) };
}

/** Alt text from the vehicle and the photo's position (owner decision: no stored alt text). */
export function photoAlt(vehicleName, index = 0, count = 1) {
  const name = String(vehicleName || 'Car').trim();
  if (count <= 1 || index === 0) return `${name}, main photo`;
  return `${name}, photo ${index + 1} of ${count}`;
}
