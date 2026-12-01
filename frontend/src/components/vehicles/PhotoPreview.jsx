import { CarImage, isCloudinary, photoAlt } from "../../ui/kit";

/*
 * Staff vehicle form: how one photo will look on the storefront BEFORE the vehicle is saved, using the same presets
 * and kit component as the storefront (docs/IMAGE_PIPELINE.md). Cloudinary uploads show the real CDN crops
 * (subject-aware); any other link is cropped by the box only, and the note says so.
 */
const VIEWS = [
  { key: "card", label: "Car card", note: "16:9, Cars list and Home", box: "aspect-video w-full", preset: "card" },
  { key: "gallery", label: "Gallery", note: "16:9, car page main photo", box: "aspect-video w-full", preset: "gallery" },
  { key: "thumb", label: "Thumbnail", note: "16:9, under the gallery", box: "aspect-video w-28", preset: "thumb" },
  { key: "phone", label: "Phone home banner", note: "3:4, phones under 640px", box: "aspect-[3/4] w-28", preset: "heroMobile" },
];

export default function PhotoPreview({ url, vehicleName, index = 0, count = 1 }) {
  if (!url) {
    return (
      <p className="rounded-ae border border-dashed border-line p-4 text-sm text-ink-muted">
        Upload a photo to see how it will look in the card, the gallery, the thumbnail and on phones before you save.
      </p>
    );
  }
  const cdn = isCloudinary(url);
  return (
    <section aria-label="Photo preview" className="rounded-ae border border-line bg-paper-2 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="ae-label text-ink-muted">Preview {index === 0 ? "(main photo)" : `(photo ${index + 1} of ${count})`}</p>
        <p className="text-xs text-ink-muted">Alt text (automatic): <span className="text-ink">{photoAlt(vehicleName, index, count)}</span></p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
        {VIEWS.map((view) => (
          <figure key={view.key} className="min-w-0">
            <CarImage src={url} preset={view.preset} sizes="240px" markHeight={view.key === "thumb" ? 20 : 36}
              alt={view.key === "card" ? photoAlt(vehicleName, index, count) : ""} className={`${view.box} rounded-ae-sm`} />
            <figcaption className="mt-1.5 text-xs">
              <span className="block font-semibold text-ink">{view.label}</span>
              <span className="text-ink-muted">{view.note}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      {!cdn && (
        <p className="mt-3 text-xs text-ink-muted">
          This photo is a link to another website, so the crops above are made by the page box only. Uploaded photos are
          cropped around the car automatically.
        </p>
      )}
    </section>
  );
}
