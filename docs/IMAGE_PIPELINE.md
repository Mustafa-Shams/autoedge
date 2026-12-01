# Listing images: fit every box, harden the pipeline (branch `image-sizing`)

Status: **Phase 1 built on `image-sizing` (not merged, not deployed).** Owner decisions 2026-12-01: upload (a) with the extra rules below, alt text (a) generated, hotlinks (a) kept with the safe fallback, phone hero (a) 3:4, new car (a) under 100 km in API and form (no DB CHECK), limits: 10 MB, **minimum 1280 px wide** (soft warning 1280–1599), ratio 1.3–2.0; presets as in section 4, no `dpr_auto`, `og` built but unused. Sections 1–6 are the Phase 0 survey; section 7 is what was built.

## 1. How listing images get in, are stored and are served today

- **No upload.** Staff paste image **URLs** into the vehicle form (`frontend/src/pages/vehicles/VehicleFormPage.jsx`: "main image URL" plus up to 8 additional URLs, reorder, "make main", edit, delete). The form saves them through `PUT /vehicles/{id}/images/bulk` (bulk replace; an older `POST /vehicles/{id}/images` adds one URL). The backend never receives an image file and never checks what a URL points to.
- **Storage:** full URLs in `vehicles.main_image_url` (Text) and `vehicle_images.image_url` (Text, with `sort_order`, `credit`, `source_url`). No Cloudinary `public_id` is stored anywhere. There is no alt-text column.
- **Cloudinary today is used only for customer trade-in photos:** the storefront uploads them straight from the browser with an **unsigned preset** (`VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET=autoedge_tradein`; DECISIONS #14). The backend has no Cloudinary credentials.
- **Serving:** the kit `CarImage` (`packages/ui-kit/src/CarImage.jsx` + `image.js`) adds `f_auto,q_auto,w_<n>` and a `srcset` **only for Cloudinary URLs**; every other URL is used exactly as stored (full original size, no srcset, no crop by the CDN). The CSS crops with `object-fit: cover` in a fixed box, so a wrong-shaped photo is cut, never stretched; a missing or failing photo shows the night gradient with a faint shield (no broken-image icon).
- **Which listing images are hotlinked?** I cannot see production (rule: no remote database). Evidence in the repo: the seed (`backend/database/storefront_seed.py --with-images`, `vehicle_images.json`) loads **Unsplash and Wikimedia Commons hotlinks** (128 Unsplash URLs, 16 cars); anything staff pasted (for example PakWheels) would also be a hotlink. The local demo database has 22 cars: 8 main images on a local test server (127.0.0.1:8099), 14 without a photo, no gallery images. To list them on production, run these **read-only** queries in the Neon SQL editor and send me the result (no URLs need to be shared, only ids and hosts):

```sql
-- Listing images not on Cloudinary (vehicle id, main/gallery, host)
SELECT vehicle_id, 'main' AS kind, split_part(split_part(main_image_url, '://', 2), '/', 1) AS host
FROM vehicles WHERE main_image_url IS NOT NULL AND main_image_url NOT LIKE 'https://res.cloudinary.com/%'
UNION ALL
SELECT vehicle_id, 'gallery', split_part(split_part(image_url, '://', 2), '/', 1)
FROM vehicle_images WHERE image_url NOT LIKE 'https://res.cloudinary.com/%'
ORDER BY 1, 2;

-- NEW cars with mileage (section 5)
SELECT vehicle_id, year, make, model, mileage_km FROM vehicles
WHERE condition_type = 'New' AND mileage_km >= 100 ORDER BY vehicle_id;
```

## 2. Every place an image is shown

| Where | File | Box | Fit | Requested today (Cloudinary only) |
|---|---|---|---|---|
| Home hero ("Newest arrival") | `components/home/HeroSlider.jsx` | full width × `.ae-hero-h` (100svh − header, 520–980px): ≈16:9–2.4:1 on desktop, **≈1:2 portrait at 390px** | cover, centre | 960/1440/1920/2560w, `sizes=100vw`, first slide eager |
| Home body-type tiles | `pages/public/HomePage.jsx` | 4:5 (phone), 3:4 (≥640) | cover | 600w, no srcset widths set |
| Car card (Cars list, Home "featured", "similar cars") | kit `CarCard.jsx` | 4:3, ≈340–420px wide | cover | 400/600/800/1200w |
| Gallery main | `components/cars/detail/DetailGallery.jsx` | 4:3, ≈60% of 1280 | cover | 640/960/1200/1600w, first eager |
| Gallery thumbnails | same | 4:3, 80–96px | cover | 160/320w |
| Lightbox | same + kit `Lightbox` | whole screen | `contain` (uncropped) | 1200/1800/2400w, **no crop** (`w_` only) |
| Compare | `pages/public/ComparePage.jsx` | 4:3, 25vw | cover | 600w + default widths |
| Wishlist | `pages/account/WishlistPage.jsx` | 4:3, 96–128px | cover | 320w + default widths |
| Account summaries (deals, purchases, receipt, checkout, enquiries, service booking) | `VehicleSummary`, `Receipt`, `CheckoutModal`, `Enquiry*`, `NewServiceBookingPage` | 4:3 or square, 32–112px | cover | 96–480w |
| Trade-in photos (customer and staff) | `TradeInsPage` (both apps) | 4:3 / square chips | cover | Cloudinary trade-in uploads |
| Garage (customer's own cars) | — | no photos | — | — |
| Staff vehicle form previews | `VehicleFormPage.jsx` | 80×56 and 48×36 | cover | **raw URL, full original size**, hidden on error |
| Staff lists / tables | — | no vehicle photos | — | — |
| Emails | — | no images (text wordmark) | — | — |
| Share / OG | `storefront/index.html` | 1200×630 static `og-image.png` (43 KB) | — | one image for the whole site |

**Real bytes served:** for Cloudinary URLs, the width asked for in `f_auto/q_auto` (typically 30–150 KB). For hotlinks, the full original every time (an Unsplash `w=1080` JPEG is roughly 150–400 KB; a pasted original can be several MB), including in 32px account chips and the staff previews. I could not measure production files (no remote access); the local test photos server is not part of the app.

**Per-car share images:** the storefront is a single-page app with no server rendering, so crawlers (WhatsApp, Facebook) only ever see the static `og-image.png`. A per-car OG preset is easy to build but nothing would use it without prerendering. I propose to build the preset and leave per-car OG out of scope.

## 3. Cloudinary limits and current configuration

- **Configured in code:** cloud name + unsigned preset for trade-ins (storefront env only); the delivery helper adds `f_auto,q_auto,w_<n>`. No signed uploads, no `public_id`, no named transformations, no allowed-fetch-domain list.
- **Free plan (please confirm in the Cloudinary console, plans change):** 25 monthly credits, where 1 credit ≈ 1,000 transformations **or** 1 GB storage **or** 1 GB bandwidth; max image upload 10 MB; max 25 megapixels per image.
- **What costs credits here:** each *distinct* derived image is one transformation, made once and then cached. Example: 30 cars × 6 photos × (about 12 preset widths) × 2–3 formats from `f_auto` ≈ 5,000–6,500 derivatives once ≈ 5–7 credits, then bandwidth only. **`dpr_auto` is not recommended together with `srcset`**: the browser already picks the right width for its pixel density, and `dpr_auto` (Client Hints) would only multiply derivatives. I propose `c_fill,g_auto,f_auto,q_auto,w_<n>,ar_<ratio>` + srcset instead.

## 4. Proposed ratio table (presets)

| Preset | Used for | Transformation | Widths (srcset) | `sizes` |
|---|---|---|---|---|
| `hero` | Home hero, desktop and tablet | `c_fill,g_auto,ar_16:9` | 1280, 1920, 2560 | `100vw` |
| `heroMobile` | Home hero below 640px (art direction through `<picture>`) | `c_fill,g_auto,ar_3:4` | 480, 780, 1170 | `100vw` |
| `tile` | Home body-type tiles | `c_fill,g_auto,ar_3:4` | 400, 600, 800 | grid |
| `card` | Car cards, compare | `c_fill,g_auto,ar_16:9` (was 4:3, see section 8) | 400, 640, 960 | grid (`(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw`) |
| `gallery` | Gallery main (box is 16:9) | `c_fill,g_auto,ar_16:9` (was 4:3) | 640, 960, 1280, 1600 | `(min-width:1024px) 60vw, 100vw` |
| `thumb` | Gallery thumbnails, wishlist, account chips | `c_fill,g_auto,ar_16:9` (was 4:3) | 160, 320, 480 | box width |
| `lightbox` | Full-screen zoom: **never cropped** | `c_limit` | 1200, 1800, 2400 | `100vw` |
| `og` | Share image (built, not used: see section 2) | `c_fill,g_auto,w_1200,h_630` | — | — |
| `blur` | Low-quality placeholder under every photo | `c_fill,ar_<same>,w_32,q_auto:low,e_blur:1000` | — | — |

All presets add `f_auto,q_auto`. Every `<img>` gets explicit `width`/`height` from the preset ratio (no layout shift), `loading="lazy"` except the first visible image, and `decoding="async"`. The original upload is stored but never requested without a transformation.

## 5. Condition vs mileage

The API accepts any `mileage_km` for any `condition_type` (`schemas/vehicle.py`, no rule). Proposal: a **New** car must have **under 100 km** (delivery and test-drive mileage); Used and Certified unchanged. Enforced in the API schema (create and update, including a partial update that changes only one of the two fields) and in the staff form. No existing row breaks it on the local demo database; production must be checked with the query in section 1. A database `CHECK` would need a migration, so it is **not** part of the plan unless you ask.

## 6. Decisions needed before Phase 1 (recommended first)

1. **Upload path (needed for server-side validation and EXIF stripping):** (a) *recommended:* a new staff endpoint `POST /vehicles/{id}/images/upload` (multipart). The backend checks the real type by content with **Pillow** (new dependency; JPEG/PNG/WebP only, SVG and everything else rejected), size ≤ 10 MB, width ≥ 1600px, ratio 1.3–2.0, and decodes the whole image (catches corrupt files). It then re-encodes it **without EXIF/GPS** and uploads it to Cloudinary with a **signed** request (new Railway variables `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`; set by you, never committed). The returned URL goes into the existing `image_url` column, so **no migration**. Pasting URLs stays possible only for Cloudinary URLs from your own cloud. (b) The same checks, but staff keep pasting any URL and the backend downloads and re-hosts it. (c) Browser-only checks (does not meet "never trust the client").
2. **Alt text:** (a) *recommended, no migration:* generated from the vehicle and position ("2018 Toyota C-HR, photo 2 of 5"), with the main image as "2018 Toyota C-HR, main photo". (b) Staff-written or view labels ("front three-quarter"): needs a new nullable column `vehicle_images.alt_text` (+ one for the main image), i.e. **a migration**. I will not start (b) without your explicit OK.
3. **Hotlinked images:** (a) *recommended:* listed by the query above; you replace them through the new uploader (they keep working meanwhile with the safe fallback, uncropped by the CDN). (b) Cloudinary "fetch" delivery so hotlinks are transformed too (needs the fetch feature and an allowed-domains list in the console; the original site can still remove the photo).
4. **Hero on phones:** (a) *recommended:* a separate 3:4 crop below 640px (art direction), so the car is not a thin strip in a tall box; (b) one 16:9 crop everywhere (cover will cut the sides heavily at 390px).
5. **New-car mileage threshold:** (a) *recommended:* under 100 km; (b) exactly 0; (c) another number.
6. **Upload limits:** (a) *recommended:* 10 MB (the Cloudinary free-plan maximum), minimum width 1600px, ratio 1.3–2.0 (covers 4:3, 3:2 and 16:9); (b) other values.

## 7. As built (Phase 1)

### Backend (no migration)
- **`POST /api/v1/vehicles/images/upload`** (`app/api/routes/vehicles.py`, logic in `app/services/vehicle_images.py`). Not tied to a vehicle id, so photos can be uploaded on "Add new vehicle" before the car exists; the form saves the returned URL with the other photos.
  - Access: manager or sales executive **and** full (write) access to the vehicles module (`require_module("vehicles")`).
  - Missing `CLOUDINARY_CLOUD_NAME`/`CLOUDINARY_API_KEY`/`CLOUDINARY_API_SECRET` → **503 "Image upload is not configured"** before anything else; never a 500.
  - Size: refused above 10 MB (Content-Length checked first, then at most 10 MB + 1 byte is read). Pixels: above 25 MP refused from the header, before decoding (decompression-bomb guard; Pillow's own bomb warning is turned into a refusal).
  - Type by **content**: Pillow must recognise JPEG, PNG or WebP; SVG/XML is detected and refused by name; GIF, PDF, empty, animated and anything else refused. The filename and the browser's content type are ignored.
  - Corrupt files: `verify()` and a full `load()`; truncated data is refused with "damaged".
  - Order of work: **`exif_transpose` first** (phone photos stored sideways are turned upright), then shape (ratio 1.3–2.0, portrait/square/very wide named in the message), then width (≥ 1280; warning below 1600), then re-encode in the same format **without EXIF, GPS or text chunks** (colour profile kept; dropped only when CMYK is converted to RGB). Heavy work runs in a worker thread (`run_in_threadpool`).
  - Rate limit: 30 uploads per user per 10 minutes (in memory, per server process) → 429 with a friendly message.
  - Signed upload (SHA-1 of `folder=autoedge/vehicles&timestamp=…` + secret) with `httpx`; the secret is used only to sign, and is scrubbed from any provider text that is logged. Logs: user id, type, size, dimensions; never the secret, key or file.
  - The returned URL must match our listing pattern, otherwise 502.
- **Folder rule** on every write path (create, update, bulk replace, add one): a URL that is **not already saved on this vehicle** must be `https://res.cloudinary.com/<our cloud>/image/upload/[v123/]autoedge/vehicles/<id>.(jpg|jpeg|png|webp)` with no transformation and no query. Saved URLs (including hotlinks, even when moved between main and gallery) stay valid. Trade-in photos (other folder), other clouds, transformed URLs and other sites are refused with "New photos must be added with “Upload photo”…". If upload is not configured, only new URLs are refused (503); everything else on the form saves.
- **New-car mileage:** `condition_type = New` needs `mileage_km < 100`, checked on create (schema) and on update for the **saved result** (an edit that changes only the condition or only the mileage is checked against the stored other field). Message: "A new car must have under 100 km. Lower the mileage, or set the condition to Used or Certified."
- New dependency: **Pillow 11.0.0** (`requirements.txt`).

### Front end
- `packages/ui-kit/src/image.js` (copied to both apps): `presetUrl`, `presetSrcSet`, `blurUrl`, `presetSize`, `isCloudinary`, `photoAlt`, `PRESETS` as in section 4. `CarImage` takes `preset` (and `mobilePreset` for the hero `<picture>`), sets width/height from the ratio, lazy-loads unless `priority`, paints the blurred 32 px copy behind Cloudinary photos, and shows "No photo yet" / "Photo unavailable" on the night placeholder (never a broken-image icon). Old `cloudImage`/`cloudSrcSet` removed.
- Storefront: hero `hero` + `heroMobile` (3:4 below 640px), tiles `tile`, cards and compare `card`, gallery `gallery`, thumbnails/wishlist/account/receipt/checkout/trade-in chips `thumb`, lightbox `lightbox` (never cropped). Alt text from `photoAlt` ("2018 Toyota C-HR, main photo" / "…, photo 2 of 5").
- Staff vehicle form: "Upload photo" (JPEG/PNG/WebP picker), progress, success/warning/error messages, the 503 text "Image upload is not configured. You can still save the rest of this form; existing photos stay as they are." `PhotoPreview` shows the card, gallery, thumbnail and phone-banner crops and the automatic alt text before saving; each photo row has a preview button and a kit thumbnail; main photo ("star") and order (arrows) as before. Mileage field shows the new-car rule. Staff trade-in photos use `thumb` and an uncropped lightbox.

### Tests
- Backend `tests/test_listing_photos.py` (25): good JPEG, PNG and WebP by content; rotated phone photo turned upright with EXIF/GPS removed; soft warning at 1376 px; wrong types (GIF bytes, SVG with and without XML header, PDF, empty); GIF image; too small, square, portrait, very wide; corrupt; oversized; too many pixels; missing configuration (503, rest of the form still saves); access (401/403); rate limit; no secret in logs; signed request never carries the secret; folder rule (hotlink kept, new hotlink / trade-in / other cloud / transformed / SVG / query refused on bulk, single add, update and create); new-car mileage on create and on one-field edits. `tests/test_vehicle_images.py` now uses listing URLs.
- Kit `image.test.js` and `CarImage.test.jsx` (both apps), storefront `DetailGallery.test.jsx` (lightbox uncropped, gallery and thumbnails in the same order, placeholder), staff `utils/vehicleRules.test.js`.

### Screenshots
`docs/UI_MIGRATION/images/` (see its README). Taken locally with photos from **Cloudinary's public demo cloud** (`res.cloudinary.com/demo`), pointed at temporarily in the local demo database and restored afterwards; nothing was uploaded anywhere.

### Not done / limits
- Photos uploaded but never saved on a vehicle stay in Cloudinary (no clean-up job).
- The rate limit is per server process (Railway runs one).
- Per-car share images need prerendering (section 2); the `og` preset is ready.
- Hotlinked photos are still served at their original size (they cannot be transformed); replace them through "Upload photo" after running the section 1 query.

## 8. Car photo boxes follow the photos: 16:9 (branch `image-ratio`, owner 2026-12-01)

The car photos are taken 16:9 (for example 1664×936). In 4:3 boxes `cover` cut about a quarter of the width and with it
the car's nose and tail. The box shape now follows the photo shape:

- **16:9:** `card` (Cars list, Home "newest", similar cars, compare), `gallery` (car page main photo), `thumb` (gallery
  thumbnails, wishlist, account chips: deals, purchases, receipt, checkout, enquiries, service booking) and the staff
  form previews and photo rows. CSS boxes `aspect-video`, skeletons `16 / 9`, `ar_16:9` in the CDN crop, width/height
  attributes from the ratio (card 640×360, gallery 960×540, thumb 320×180). Account chips keep their old widths
  (the photo is just shorter) so phone rows keep the same text width; the wishlist photo grows to 160px from 640px.
- **Unchanged:** home hero 16:9 with the 3:4 phone crop, body-type tiles 3:4, lightbox never cropped. Customer trade-in
  photos (any shape, uploaded by customers) keep their square chips.
- **Phones:** the gallery photo is 358×201 at 390px. It reads well, so it stays 16:9; 3:2 would cut 16:9 photos again.
- **Staff hint** beside "Upload photo": "Best: 16:9 landscape, car centred and filling about 65 to 70 percent of the
  width with empty space around it." Uploads still accept ratios 1.3 to 2.0 (a 4:3 or 3:2 photo is trimmed top and
  bottom to 16:9; the preview shows it before saving).
- Screenshots: `docs/UI_MIGRATION/images-16x9/` (before/after, README inside).
