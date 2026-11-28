// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/*
 * Image sizing for Cloudinary delivery URLs (pure, no dependency).
 * cloudImage(url, width): for a Cloudinary URL (".../image/upload/...") inserts "f_auto,q_auto,w_<width>" right after
 * "/upload/", so the CDN serves a resized, modern-format copy. Anything else (local files, other hosts, empty values,
 * a bad width) is returned unchanged. A URL that already carries a transformation after "/upload/" is also returned
 * unchanged, so sizes are never stacked.
 */
const UPLOAD = '/image/upload/';
// One Cloudinary transformation component, e.g. "w_800", "c_fill", "f_auto", "q_auto:good", "ar_4:3".
const STEP = /^[a-z]{1,3}_[^,/]+$/;

function isCloudinary(url) {
  if (typeof url !== 'string' || !url.includes(UPLOAD)) return false;
  try {
    const { protocol, hostname } = new URL(url);
    return (protocol === 'https:' || protocol === 'http:') && (hostname === 'res.cloudinary.com' || hostname.endsWith('.cloudinary.com'));
  } catch {
    return false;
  }
}

function hasTransformation(rest) {
  const first = rest.split('/')[0];
  return first.split(',').every((part) => STEP.test(part));
}

export function cloudImage(url, width) {
  const w = Math.round(Number(width));
  if (!isCloudinary(url) || !Number.isFinite(w) || w <= 0) return url;
  const at = url.indexOf(UPLOAD) + UPLOAD.length;
  const rest = url.slice(at);
  if (hasTransformation(rest)) return url;
  return `${url.slice(0, at)}f_auto,q_auto,w_${w}/${rest}`;
}

/** srcset string for a Cloudinary URL at the given widths; undefined for any other URL (the plain src is used). */
export function cloudSrcSet(url, widths) {
  if (!isCloudinary(url)) return undefined;
  const sized = widths.map((w) => [cloudImage(url, w), w]);
  if (sized.every(([u]) => u === url)) return undefined; // already transformed: nothing to vary
  return sized.map(([u, w]) => `${u} ${w}w`).join(', ');
}
