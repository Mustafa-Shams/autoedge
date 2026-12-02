/**
 * Several listing photos at once (staff-multi-upload). Pure helpers, so the rules are tested without a browser:
 * which files fit the free photo places, quick per-file checks, a small upload queue (a few at a time) and the
 * count-aware messages. The server (POST /vehicles/images/upload) still checks every photo: width, shape, type, size.
 */

export const MAX_ADDITIONAL = 8;            // a listing holds 1 main photo + 8 additional photos
export const UPLOAD_CONCURRENCY = 2;        // files sent at the same time; the rest wait their turn
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const PHOTO_ACCEPT = PHOTO_TYPES.join(",");
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;

export const TOO_LARGE = "This photo is larger than 10 MB. Export it smaller (for example as a JPEG) and try again.";
export const WRONG_TYPE = "Only JPEG, PNG or WebP photos can be used. Choose a different file.";
export const NOT_CONFIGURED = "Image upload is not configured. You can still save the rest of this form; existing photos stay as they are.";
export const UPLOAD_FAILED = "The photo could not be uploaded. Please try again.";
export const NO_PLACE = "No free photo place is left. Remove a photo first.";
export const LEAVE_WARNING = "Photos are still uploading. If you leave now, they will not be added. Leave this page?";

const EXTENSIONS = /\.(jpe?g|png|webp)$/i;

/** Free photo places: the main photo (if empty) plus the additional places that are not used yet. */
export function freeSlots({ mainUrl, additionalCount }) {
  return (mainUrl?.trim() ? 0 : 1) + Math.max(MAX_ADDITIONAL - additionalCount, 0);
}

/** Quick check of one file before it is sent. Returns the reason it cannot be used, or null. */
export function checkPhotoFile(file) {
  const typeOk = file.type ? PHOTO_TYPES.includes(file.type) : EXTENSIONS.test(file.name || "");
  if (!typeOk) return WRONG_TYPE;
  if (file.size > PHOTO_MAX_BYTES) return TOO_LARGE;
  return null;
}

/**
 * Splits the picked files, in the order picked. A file that fails the quick check is listed as failed with its
 * reason (no Retry: the same file would fail again) and does not use a photo place. The first usable files that fit
 * the free places wait to be uploaded; usable files beyond the free places are skipped and only counted.
 */
export function planUploads(files, slots, nextId = (i) => i) {
  const items = [];
  let queued = 0;
  let skipped = 0;
  Array.from(files || []).forEach((file, i) => {
    const reason = checkPhotoFile(file);
    const base = { id: nextId(i), file, name: file.name || `Photo ${i + 1}`, url: null, warning: null };
    if (reason) items.push({ ...base, status: "failed", reason, retryable: false });
    else if (queued < slots) { items.push({ ...base, status: "waiting", reason: null, retryable: true }); queued += 1; }
    else skipped += 1;
  });
  return { items, skipped };
}

/** Turns an upload error into the message shown on that file's row. */
export function uploadErrorText(err) {
  if (err?.response?.status === 503) return NOT_CONFIGURED;
  const detail = err?.response?.data?.detail;
  return typeof detail === "string" && detail ? detail : UPLOAD_FAILED;
}

/**
 * Runs `worker(item)` for each item, at most `concurrency` at the same time. One failure does not stop the
 * others. `onChange(id, patch)` reports every status change: uploading, then done (url, warning) or failed (reason).
 */
export async function runUploads(items, worker, onChange, concurrency = UPLOAD_CONCURRENCY) {
  const queue = [...items];
  async function lane() {
    while (queue.length) {
      const item = queue.shift();
      onChange(item.id, { status: "uploading", reason: null });
      try {
        const result = await worker(item);
        onChange(item.id, { status: "done", url: result.url, warning: result.warning || null, reason: null });
      } catch (err) {
        onChange(item.id, { status: "failed", reason: uploadErrorText(err) });
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, lane));
}

/**
 * Places the uploaded photos after the existing ones, in the order picked (not the order they finished). If the
 * listing has no main photo, the first one becomes the main photo. Places that are full are never overfilled.
 */
export function placeUploaded({ mainUrl, images }, urls) {
  let main = mainUrl?.trim() || "";
  const next = [...images];
  for (const url of urls) {
    if (!main) main = url;
    else if (next.length < MAX_ADDITIONAL) next.push({ image_url: url, sort_order: next.length + 1 });
  }
  return { mainUrl: main, images: next };
}

const photos = (n) => `${n} photo${n === 1 ? "" : "s"}`;

/** The message under the Upload button once a round of uploads has finished. */
export function summaryMessage({ added, failed, skipped, warnings = [] }) {
  const parts = [];
  if (added) parts.push(added === 1
    ? "Photo uploaded. Check the preview, then save the vehicle to publish it."
    : `${photos(added)} uploaded. Check the preview, then save the vehicle to publish them.`);
  if (failed) parts.push(`${photos(failed)} could not be uploaded; the reason is next to ${failed === 1 ? "it" : "each one"} in the list above.`);
  if (skipped) parts.push(`${photos(skipped)} skipped: a listing holds ${MAX_ADDITIONAL + 1} photos (1 main and ${MAX_ADDITIONAL} more), so only the first ones that fit were uploaded.`);
  if (warnings.length) parts.push(...new Set(warnings));
  if (!parts.length) return null;
  const tone = failed && !added ? "error" : (failed || skipped || warnings.length ? "warning" : "success");
  return { tone, text: parts.join(" ") };
}

/** The short live-region line while uploads run, e.g. "Uploading photos: 2 of 5 done, 1 failed." */
export function progressText(items) {
  const done = items.filter((i) => i.status === "done").length;
  const failed = items.filter((i) => i.status === "failed").length;
  return `Uploading photos: ${done} of ${items.length} done${failed ? `, ${failed} failed` : ""}.`;
}
