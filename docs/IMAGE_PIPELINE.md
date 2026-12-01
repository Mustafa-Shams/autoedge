# Listing images: fit every box, harden the pipeline (branch `image-sizing`)

Status: **Phase 0 done (read-only survey). Waiting for the owner's "go" and the decisions in section 6.**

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
| `card` | Car cards, compare | `c_fill,g_auto,ar_4:3` | 400, 640, 960 | grid (`(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw`) |
| `gallery` | Gallery main (box is 4:3) | `c_fill,g_auto,ar_4:3` | 640, 960, 1200, 1600 | `(min-width:1024px) 60vw, 100vw` |
| `thumb` | Gallery thumbnails, wishlist, account chips | `c_fill,g_auto,ar_4:3` | 160, 320 | box width |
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
