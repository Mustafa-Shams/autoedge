# HANDOFF — AutoEdge

## UI RULE (mandatory)

Everything created or changed in this project, big or small, must follow the new UI/UX design and be compatible with it: web pages, components, modals, toasts, empty/error/loading states, emails, PDFs/printables, error pages, copy tone, spacing, colours, fonts, icons, light/dark behaviour and mobile widths (390px and up).

- **Single source of truth:** `packages/ui-tokens/tokens.json` (theme G). `node packages/sync.mjs` copies it into the storefront, the staff portal and `backend/app/emails/tokens.json`; `node packages/sync.mjs --check` must pass. Rules: `docs/UI_SPEC.md` section 0. Emails: `backend/app/emails/theme.py` maps roles to tokens and `backend/app/emails/layout.py` is the one shared email layout (`docs/EMAIL_UI.md`).
- Never copy colour values into new places; read them from the tokens.
- **No feature is done until it is checked against the new UI. A change that uses the old look is a bug.**

UI compliance checklist (part of the Definition of Done; tick it in every report):
- [ ] Uses the design tokens from the single source of truth, no hard-coded one-off colours or fonts.
- [ ] Looks right at 390px, tablet and desktop.
- [ ] Light and dark behaviour checked where it applies.
- [ ] Loading, empty, error and success states exist and match the new UI.
- [ ] Emails use the shared layout; PDFs/printables use the new look.
- [ ] Copy follows the new UI tone.
- [ ] Screenshots attached for every visible change.

## Current state — December 3, 2026 (staff multi-upload on `staff-multi-upload`, not merged)

Resume here first.

| Area | State |
|---|---|
| Branch `staff-multi-upload` | From `main` 397782a (staff panel art merged). Not pushed, not merged, nothing deployed, **no migration, no backend change**. The staff vehicle form's "Upload photos" button takes several JPEG/PNG/WebP files at once and sends them 2 at a time to the existing `POST /vehicles/images/upload`. Each file shows Waiting, Uploading, Done or Failed with the reason; Retry for files the server refused. Limit unchanged: 1 main + 8 more (owner); extra files are skipped and counted. New photos go after the existing ones in the order picked; the first becomes main if there is none. Upload, Retry, Update/Add and Cancel are disabled while uploading, and leaving asks first. The bottom save error scrolls into view. Rules in `frontend/src/utils/photoUploads.js`, pieces in `frontend/src/components/vehicles/PhotoUploads.jsx`, `frontend/src/hooks/useLeaveWarning.js`. Decisions: DECISIONS.md "Staff multi-upload". |
| Tests | Backend pytest 453 passed (one run had a dropped local Postgres connection at test setup while a database copy was being made; that file re-run alone: 13 passed); Vitest storefront 160, staff 144 (new `utils/photoUploads.test.js` 18 and `components/vehicles/PhotoUploads.test.jsx` 9; each in Asia/Karachi and UTC; colour guard included); `sync.mjs --check` passes; lint 0 errors (33 and 13 warnings, as before); both builds pass. |
| Screenshots | `docs/UI_MIGRATION/staff-multi-upload/` (1280 and 390, README). Taken with the upload endpoint answered by a local stand-in (no Cloudinary), see the README. |

## Previous state — December 2, 2026 (staff panel art on `staff-panel-art`, merged)

| Area | State |
|---|---|
| Branch `staff-panel-art` | From `main` 8d9d16b (VIN rules merged). Not pushed, not merged, nothing deployed, no migration. The staff sign-in panel (`frontend/src/components/layout/AuthLayout.jsx`, Sign in and Change your password) shows the storefront's brand portrait (`frontend/public/brand/auth-panel-portrait.jpg`, identical copy) with token scrims, desktop only (`frontend/src/config/panelArt.js`). Survey of other dark blocks: none else qualifies; two items wait for the owner (README "For the owner"). |
| Contrast | Every panel text passes AA against the lightest pixel behind it (worst: "CAR SHOWROOM" under the lockup 4.51:1 at 1024×768, 7.74:1 from 1280; all others 5.94:1 or more). |
| Tests | Backend pytest 453 passed; Vitest storefront 160, staff 117 (new `AuthLayout.test.jsx` 5; each in Asia/Karachi and UTC; colour guard included); `sync.mjs --check` passes; lint 0 errors (33 and 13 warnings, as before); both builds pass. |
| Screenshots | `docs/UI_MIGRATION/staff-panel-art/` (before/after at 1280, 1920, 390; survey; README; contrast.json). |

## Previous state — December 2, 2026 (VIN rules on `vin-rules`, merged)

Resume here first.

| Area | State |
|---|---|
| Branch `vin-rules` | From `main` cee030e (card name gap merged). Not pushed, not merged, nothing deployed. **Has a migration: `0019_vin_rules`** (additive, reversible, one transaction, never run against production; tested locally only). One VIN rule everywhere (normalise, then 17 characters without I, O or Q), one message in both apps, duplicates refused on listings and at intake, a customer's trade-in VIN flagged for staff (never blocked), a new required VIN on the storefront trade-in request, optional VIN on garage cars, old invalid VINs fixed at the next edit. Design, owner answers and future steps: docs/VIN_RULES.md, DECISIONS.md. |
| Tests | Backend pytest 453 passed (new `test_vin.py` 45: the 19 shared cases, every entry route, duplicates in any case or spacing, trade-in flagged not blocked, public pages never show the customer's VIN, old invalid rows, migration guard and round trip); Vitest storefront 160, staff 112 (each in Asia/Karachi and UTC; includes `utils/vin.test.js` on the same cases and the colour guard); `sync.mjs --check` passes; lint 0 errors (33 and 13 warnings, as before); both builds pass. |
| Screenshots | `docs/UI_MIGRATION/vin/` (14 shots at 1280 and 390, README, checks.json). |
| Docs | VIN_RULES.md, DECISIONS.md, this file; `docs/ERD/` (DATA_DICTIONARY, BUSINESS_RULES B31 and C9.6–C9.8, ENTITY_SHEETS, schema.sql regenerated from a migrated copy) updated but **uncommitted** (owner). |

### Deploy order for the VIN rules (the owner runs these; never from an agent)

Before the migration, the owner checked Neon PRIMARY read-only: 0 invalid VINs and 0 duplicates in every table (every
VIN column empty). **The owner cleared the one test value in `customer_vehicles` cv_id 1 before the migration.**

1. **Create a Neon backup branch** of the primary branch.
2. **Run the migration on the PRIMARY branch with the DIRECT (non-pooled) connection string**:
   `alembic upgrade head` (0018_customer_cards → 0019_vin_rules). It first checks for VINs longer than 17 characters
   and for duplicates within one table; if it finds any it stops and changes nothing. Then: listing and garage VIN
   columns 30 → 17 characters, new `trade_in_requests.vin` with an index, and four `NOT VALID` format checks.
3. **Run `scripts/post_migration_check.py`** (`DB_CHECK_URL` = the same direct string): head 0019, the new column,
   every VIN column 17 long, the four checks, **0 invalid stored VINs** and 0 duplicates within a table.
4. **Only then merge and push** (Railway deploys the backend, Vercel the storefront and staff portal). Deploy both apps
   with the backend: the storefront trade-in form now sends the VIN the new backend requires.

Rollback: `alembic downgrade 0018_customer_cards` drops the four checks, the new column and its index, and sets the two
VIN columns back to 30 characters (no data is changed), together with redeploying the previous code.

## Previous state — December 2, 2026 (card name gap on `card-name-gap`, merged)

Resume here first.

| Area | State |
|---|---|
| Branch `card-name-gap` | From `main` 1b21a3b (card v2 merged). Not pushed, not merged, nothing deployed, no migration. Card front: "VALID THRU" and the expiry moved from x 130 to x 210 (viewBox units) for a clear gap after the holder name; long-name squeeze kept; nothing else moved. Gap 83–111px; both texts now clear of the band (7.45–10.48:1). |
| Tests | Backend pytest 408 passed; Vitest storefront 139, staff 91 (each in Asia/Karachi and UTC); colour guard passes; `sync.mjs --check` passes; lint 0 errors (33 and 13 warnings, as before); both builds pass. |
| Screenshots | `docs/UI_MIGRATION/card-name-gap/` (before/after, README, checks.json). |

## Previous state — December 2, 2026 (card styling v2 on `card-styling-v2`, merged)

Resume here first.

| Area | State |
|---|---|
| Branch `card-styling-v2` | From `card-styling` d9b2916 (not merged into main yet). Not pushed, not merged, nothing deployed, no migration. Kit `DemoCard` redrawn exactly to the owner-approved mock-up: one SVG per face, 300 × 189 viewBox (compact card = same artwork scaled), band + green line (+ white line on the front) on the RIGHT of both faces, rings, shield, "AE" monogram, all text on top; states active / frozen / expired; tokens only. The v1 state CSS in base.css was removed (states are now SVG colours). |
| Contrast | Owner chose option 2 narrowly: back "AUTOEDGE DEMO BANK" 50% → 65%, small labels ("VALID THRU", "CARD HOLDER") 60% → 80%; monogram and green-line crossings accepted (numbers in DECISIONS.md). "VALID THRU" 3.00 / 3.98:1 (green line) and the frozen back "AUTOEDGE DEMO BANK" 4.01–4.10:1 also accepted by the owner; "CARD HOLDER" stays at 80%. No open contrast items. |
| Tests | Backend pytest 408 passed; Vitest storefront 139, staff 91 (each in Asia/Karachi and UTC); colour guard passes; `sync.mjs --check` passes; lint 0 errors (33 and 13 warnings, as before); both builds pass. |
| Screenshots | `docs/UI_MIGRATION/card-styling-v2/` (before = v1, after, README, checks.json). |

## Previous state — December 2, 2026 (card styling on `card-styling`, not merged; superseded by v2)

Resume here first.

| Area | State |
|---|---|
| Branch `card-styling` | From `main` 449b1a5. Not pushed, not merged, nothing deployed, no migration. Kit `DemoCard` restyled (front and back): dark night base, red band at the buttons' 30° slant with thin green and white lines, faint shield and ring watermark (inline SVG, colours from tokens), states active / frozen (slate, grey band, Frozen label) / expired (muted, Expired label). New tokens: `card-chip`, `card-chip-dark`, `card-magstripe`, `card-soft-white`, `card-slate`, `card-slate-2` (synced to both apps and the email theme). |
| Tests | Backend pytest 408 passed; Vitest storefront 137, staff 91 (each in Asia/Karachi and UTC); colour guard passes; `sync.mjs --check` passes; lint 0 errors (33 and 13 warnings, as before); both builds pass. |
| Screenshots | `docs/UI_MIGRATION/card-styling/` (before/after, README, checks.json: AA contrast and band clearance measured in Chrome). |

## Previous state — December 2, 2026 (bank statement and double-submit tests on `bank-statement-tests`, merged)

Resume here first.

| Area | State |
|---|---|
| Branch `bank-statement-tests` | From `main` 97d8e09 (card system merged). Not pushed, not merged, nothing deployed, no migration. Bank page statement rebuilt with the new UI kit and tokens only (`storefront/src/components/account/BankStatement.jsx`: table from 1280px, cards below, kit Select and Pagination, loading / error with Retry / empty / filtered-empty states); no old class names left on the Bank page. New `backend/tests/test_double_submit.py`: concurrent double submits with the same key charge the reservation deposit and the service booking fee once (both requests get the same result); both tests fail when the re-check after the card lock is removed. |
| Tests | Backend pytest 408 passed (new `test_double_submit.py` 2); Vitest storefront 134, staff 91 (each in Asia/Karachi and UTC); `sync.mjs --check` passes; lint 0 errors (33 and 13 warnings, as before); both builds pass. |
| Screenshots | `docs/UI_MIGRATION/bank-statement/` (before/after, README). |

## Previous state — December 2, 2026 (card system on `card-system`, merged)

Resume here first.

| Area | State |
|---|---|
| Branch `card-system` | From `phase1-fixes` / `main` d1d5021. Not pushed, not merged, nothing deployed. **Has a migration: `0018_customer_cards`** (additive, reversible, backfills one card per customer), tested locally only (upgrade, re-run, downgrade, re-upgrade, backfill gap-fill, post_migration_check on a copy of the demo database). One demo card per customer; payments (deposit, purchase, service fee) authorised by the card CVV (HMAC under `CARD_CVV_SECRET`, never stored); lockout 5 in 15 min; freeze / unfreeze; flip card UI (kit `DemoCard`). Design and owner answers: docs/CARD_SYSTEM.md. |
| Tests | Backend pytest 406 passed (new `test_cards.py` 14; payment tests now pay with the CVV); Vitest storefront 129, staff 91 (each in Asia/Karachi and UTC); `sync.mjs --check` passes; lint 0 errors (33 and 13 warnings, as before); both builds pass. |
| Screenshots | `docs/UI_MIGRATION/cards/` (before/after at 1280 and 390, README). |
| Docs | CARD_SYSTEM.md, DECISIONS.md, EMAIL_UI.md (section 13), NOTIFICATIONS_AUDIT.md (card events), DEMO.md, UI_SPEC.md; `docs/ERD/` updated but **uncommitted** (owner). |

### Deploy order for the card system (the owner runs these; never from an agent)

1. **Set `CARD_CVV_SECRET` in Railway** (backend service): 32 or more random characters, e.g. the output of
   `python -c "import secrets; print(secrets.token_urlsafe(48))"`. Never commit or print it. Without it, card
   payments answer 503 and nothing is charged. Changing it later changes every CVV.
2. **Create a Neon backup branch** of the primary branch.
3. **Run the migration on the PRIMARY branch with the DIRECT (non-pooled) connection string**:
   `alembic upgrade head` (0017_password_reset → 0018_customer_cards). It creates `customer_cards` and one card per
   existing customer in one transaction.
4. **Run `scripts/post_migration_check.py`** (`DB_CHECK_URL` = the same direct string): it now checks the head is
   0018, the card table and its two unique indexes exist, every customer has exactly one card, and card numbers are
   unique 16-digit demo numbers.
5. **Only then merge and push** (Railway deploys the backend, Vercel the storefront and staff portal). Deploy both
   apps together: the payment field changes from `password` to `cvv`, so an old storefront cannot pay against the new
   backend. Customers created by the old code after step 3 get their card on first use.

Rollback: `alembic downgrade 0017_password_reset` drops `customer_cards` only (nothing else changes), together with
redeploying the previous code.

## Previous state — December 2, 2026 (phase-1 fixes on `phase1-fixes`, merged)

Resume here first.

| Area | State |
|---|---|
| Branch `phase1-fixes` | From `main` 8d442c9 (phase1-flows and panel-art merged). Not pushed, not merged, nothing deployed, **no migration**. 1) Demo and reserved addresses (example.com/.org/.net and their subdomains, `.test`, `.invalid`, `.localhost`, `.example`, plus `EMAIL_SUPPRESS_DOMAINS`) are never sent: `email_service.send()` marks the row Skipped, "Demo address, not sent" (the one send path); the staff Email log shows the reason under the status and hides Retry for those rows. 2) Customer times use one formatter, `app/core/showroom_time.py` (zone from `settings.SHOWROOM_TIMEZONE`), e.g. "Dec 5, 2026, 3:30 PM (Karachi time)": test drive requested/confirmed/moved, service booked/confirmed, pickup deadline, trade-in inspection, deal timeline. 3) Staff can change a test drive's time (same slot rules as online; taken slot = 409); the customer gets "Test drive moved". 4) Full page tests for the booking page (jsdom, dev only). |
| Tests | Backend pytest 392 passed (new `test_phase1_fixes.py` 16); Vitest storefront 117, staff 91 (each in Asia/Karachi and UTC); `sync.mjs --check` passes; lint 0 errors (33 and 13 warnings, as before); both builds pass. |
| Screenshots | `docs/UI_MIGRATION/phase1-fixes/` (before/after, README). |
| Waiting on the owner | Review and merge. Deploy note: no new variables; new storefront devDependency `jsdom` 30.1.3 (tests only, not in the build). |

## Previous state — December 2, 2026 (panel art on `panel-art`, merged)

Resume here first.

| Area | State |
|---|---|
| Branch `panel-art` | From `main` 1adfda5 (phase1-flows merged). Not pushed, not merged, nothing deployed, no migration. Owner images in `storefront/public/brand/` (portrait 1600x2000, wide 2400x1350, sizes checked). `AuthSidePanel` shows the portrait by default on log in, sign up, forgot and reset password (`AuthLayout` default `image = PANEL_ART.portrait`), with token scrims; About's story panel shows the wide image whole with the page line below it (`brandInImage`, owner decision). Artwork settings in `storefront/src/config/panelArt.js`. |
| Tests | Backend pytest 376 passed; Vitest storefront 111 (Asia/Karachi and UTC), staff 89; `sync.mjs --check` passes; lint 0 errors (33 and 13 warnings, as before); both builds pass. |
| Screenshots | `docs/UI_MIGRATION/panel-art/` (before/after, README, checks). |
| Waiting on the owner | Review and merge. Deploy note: two new static files (420 KB together) served from `/brand/`; desktop only. |

## Previous state — December 2, 2026 (phase-1 flows on `phase1-flows`, merged)

Resume here first.

| Area | State |
|---|---|
| Branch `phase1-flows` | From `main` ea1e518. Not pushed, not merged, nothing deployed, **no migration**. A) notifications complete and central (`services/customer_events.py`; audit and before/after in docs/NOTIFICATIONS_AUDIT.md), manager "decline cancellation" action, cancellation timeline; **sale cancellation refund changed from 20% to 80%** (20% fee) by owner rule. B) rule-based compare suggestions (bar + car page). C) service flow: clickable service cards, service preselected, empty garage → Add a car → back, no overlapping bookings for one car. D) Leaflet/OpenStreetMap map at Teen Talwar, Clifton (demo) on Contact and Home; new demo address everywhere. |
| Tests | Backend pytest 376 passed (new: `test_notifications.py` 11, `test_compare_suggestions.py` 2, `test_service_flow.py` 1); Vitest storefront 109, staff 89 (each passes in Asia/Karachi and UTC); `sync.mjs --check` passes; lint 0 errors (storefront 33, staff 13 warnings, as before); both builds pass (Leaflet is its own lazy chunk). |
| Screenshots | `docs/UI_MIGRATION/phase1/` (before/after, README). |
| Waiting on the owner | Run the read-only refund query (NOTIFICATIONS_AUDIT.md) on Neon; review; merge. Deploy note: no new variables; new dependency Leaflet 1.9.4 (storefront, installed by Vercel's build). Map tiles come from tile.openstreetmap.org (OSM tile usage policy: light use, attribution shown). |

## Previous state — December 1, 2026 (phase-0 polish on `phase0-polish`, merged)

Resume here first.

| Area | State |
|---|---|
| Branch `phase0-polish` | From `main` e186486. Not pushed, not merged, nothing deployed, no migration, no API change. (1) Slanted split button in every email (border triangles + VML for Outlook on Windows; upright fallback); (2) compare bar only on the cars list, car pages and compare page, one instance in the shell, height-based padding, no overlap with scroll-to-top, "Choose another car to compare" on a selected car's own page; (3) hero Pause in the bottom control row + scroll padding for the sticky header; (4) `AuthSidePanel` replaces the empty dark panels (auth pages, About, Contact). |
| Tests | Backend pytest 362 passed (50 new email-button tests in `tests/test_email_layout.py`); Vitest storefront 98, staff 89 (each passes in Asia/Karachi and UTC); `sync.mjs --check` passes; lint 0 errors (storefront 33, staff 13 warnings, as before); both builds pass. |
| Screenshots | `docs/UI_MIGRATION/phase0/` (before/after, README); email previews `docs/EMAIL_PREVIEWS/` (incl. the no-slant fallback). |
| Next (owner) | Compare suggestions (next brief); hero images and the AuthSidePanel `image` to be supplied by the owner. |

## Previous state — December 1, 2026 (16:9 car photo boxes on `image-ratio`, merged)

Resume here first.

| Area | State |
|---|---|
| Branch `image-ratio` | From `image-sizing` (which is from `main` cdfc25d). Car photo boxes and presets card/gallery/thumb are 16:9 (were 4:3), hero/tiles/lightbox unchanged, staff preview 16:9 plus an upload hint. Front end only: no backend, API or migration change. IMAGE_PIPELINE.md section 8. Merge `image-sizing` and `image-ratio` together (the deploy note for `image-sizing` below still applies: set the three CLOUDINARY_* variables first). |
| Tests | Backend pytest 312 passed; Vitest storefront 83, staff 89 (each passes in Asia/Karachi and UTC); `sync.mjs --check` passes (124 files); lint 0 errors (storefront 33, staff 13 warnings, as before); both builds pass. |
| Screenshots | `docs/UI_MIGRATION/images-16x9/` (before/after at 1280 and 390). |

## Previous state — December 1, 2026 (listing images on `image-sizing`, not merged)

Resume here first. Details: docs/IMAGE_PIPELINE.md (section 7 = as built).

| Area | State |
|---|---|
| `main` | cdfc25d (`email-new-ui` merged). |
| Branch `image-sizing` | From `main`. Not pushed, not merged, nothing deployed, **no migration**. One image helper with presets for both apps; every storefront photo on a preset; uncropped lightbox; 3:4 phone hero; staff upload with server checks (Pillow), signed Cloudinary upload into `autoedge/vehicles`, folder rule for new URLs; live crop preview and automatic alt text in the staff form; new car must have under 100 km (API + form). |
| Tests | Backend pytest 312 passed (25 in `tests/test_listing_photos.py`); Vitest storefront 82, staff 88 (each passes in Asia/Karachi and UTC); `sync.mjs --check` passes (124 files); lint 0 errors (storefront 33, staff 13 warnings, as before); both builds pass. |
| Screenshots | `docs/UI_MIGRATION/images/` (README inside). |
| Waiting on the owner | Results of the two read-only SQL queries in IMAGE_PIPELINE.md section 1 (hotlinked images, New cars with mileage); the three Railway variables below; review and merge. |
| Repo root | `.gitignore` refuses image files in the root, `* - AutoEdge showroom/` folders and `local-images/`. |

### Deploying `image-sizing` (owner only; agents never run these)

1. **Before merging**, in Railway → backend service → Variables, add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` (Cloudinary console → Settings → API Keys). Paste them without quotes; never share or commit them. No upload preset is needed (uploads are signed by the server).
2. If they are missing after the deploy, staff see "Image upload is not configured. You can still save the rest of this form; existing photos stay as they are." when they press "Upload photo", and adding a *new* photo URL is refused with the same message. Everything else (prices, stock, existing photos, the storefront) keeps working.
3. Railway installs Pillow from `requirements.txt` on the next deploy. No database change.
4. Run the two read-only queries (IMAGE_PIPELINE.md section 1) and replace hotlinked photos through "Upload photo". Fix any New car with 100 km or more (set the real mileage or change it to Used/Certified); the form will not save it otherwise.
5. Check: staff portal → Vehicles → edit a car → Upload photo (a 1600×900 JPEG) → preview shows four crops → save → the car page shows the photo; a portrait photo is refused with a clear message.

## Previous state — November 30, 2026 (emails on the new UI + UI gap migration on `email-new-ui`, merged)

Resume here first.

| Area | State |
|---|---|
| `main` | d59ded6 (F1 merged; deployment is the owner's call). |
| Branch `email-new-ui` | From `main`. Not pushed, not merged, nothing deployed. UI rule at the top of CLAUDE.md/HANDOFF; every email on one shared layout (docs/EMAIL_UI.md); UI gap audit, low-risk fixes and the owner's answers Q1–Q7 (docs/UI_GAP_AUDIT.md): tuned colours now in `tokens.json`, three dead components deleted, account menu in sentence case, `theme-color` from `sync.mjs`, storefront error boundary. Colour guards in backend and both apps (no exceptions left). No migration, no API change. |
| Email previews | `python scripts/render_email_previews.py` → `docs/EMAIL_PREVIEWS/index.html` (+ screenshots). Sample data only. |
| UI screenshots | `docs/UI_MIGRATION/before`, `after`, `round2`, `q7-error-page`; summary in `docs/UI_MIGRATION/README.md`. |
| Tests | Backend pytest 287 passed (72 in `tests/test_email_layout.py`); Vitest storefront 68, staff 75 (each passes in Asia/Karachi and UTC; includes the colour guard and 6 error-boundary tests); `node packages/sync.mjs --check` passes (122 files); lint 0 errors (storefront 33 warnings, staff 13, all pre-existing); both builds pass. |
| Waiting on the owner | Final review and merge decision. Q1–Q7 answered and done (Q2 kept, Q3 = task T1 after the expo, written up in UI_GAP_AUDIT.md). |
| Repo root | The owner's Toyota C-HR photo PNGs are ignored by `/2018-toyota-c-hr*.png` in `.gitignore` (vehicle photos belong in Cloudinary, not git). |
| Live check (owner) | After deploy, send the manager test email from the staff Email log to your own address, then trigger a password reset for a test account; check both in Gmail web, Gmail app and Outlook. |

## Previous state — November 30, 2026 (F1 forgot password on `f1-forgot-password`, not merged)

Resume here first.

| Area | State |
|---|---|
| `main` | 005c6fc "Merge ui-overhaul" (the UI overhaul is merged into `main`; deployment is the owner's call). |
| Branch `f1-forgot-password` | From `main`. Customer forgot/reset password, staff "Send password reset link", staff can no longer set customer passwords. Not pushed, not merged. Rules: DECISIONS.md "F1". |
| Migration | `0017_password_reset` (new table `password_reset_tokens`, `customer_accounts.auth_version`, `email_outbox.is_sensitive`). Tested locally: upgrade, downgrade, re-upgrade on a throwaway copy and on `autoedge_demo_local` (now at 0017). The downgrade refuses to run once the token table has rows (audit trail). |
| Tests | Backend pytest 215 passed (14 F1 tests in `tests/test_password_reset.py`); Vitest staff 74, storefront 61; lint unchanged. |

### F1 after approval (November 30)

- The owner approved F1. Queued "Password reset email" rows #49 and #51 in `ui-shots/f1/staff-email-log-1440.png` were made at 11:17 (screenshot 11:18) by the walkthrough's link helper, before commit 7d23893 (11:25). That helper issued links without a delivery task, and before 7d23893 link rows always started Queued. Now every outbox writer logs Skipped at once when no provider is configured (`notify`, `password_reset._issue`, the manager test email). Test: `test_no_provider_never_leaves_a_queued_row`.
- The staff "Send password reset link" answer now reports what happened: `{"email_status": "Skipped" | "Queued", "message": ...}`. The customer page shows a warning toast "Email delivery is not configured, so no reset email was sent…" or a success toast "Reset email queued…" (commit 4fcb716). The line under the button says "Last reset email **sent** …" only when that email's outbox status is Sent, and "**requested**" otherwise (Skipped, Queued, Failed, Suppressed). `GET /customers/{id}/password-link` returns `email_status`, taken from the customer's newest link email; link emails are created only together with their token.
- `scripts/post_migration_check.py` now expects `0017_password_reset` and checks the F1 table and columns.
- Rehearsed locally on a throwaway copy of `autoedge_demo_local`: downgrade to 0016, then db_check, upgrade to 0017, db_check, compare and post-migration check. Result: alembic 0016 -> 0017, tables 33 -> 34, `+ password_reset_tokens` (0 rows), "No existing table lost rows.", "All checks passed."

### Deploying F1 (owner only; agents never run these)

Order matters in one direction. The new backend reads `auth_version`/`is_sensitive`, so the migration must run **before** the new backend starts. The old backend works on the migrated schema: both new columns have server defaults and the old code never touches the new table. So: migrate first, then push.

1. Neon: create backup branch `pre-f1-YYYYMMDD` from the primary at **Now**.
2. Railway variables (no new ones required): `STORE_BASE_URL` must be the live storefront URL, because the links use it. Real delivery needs `EMAIL_PROVIDER=brevo`, `EMAIL_API_KEY` and `EMAIL_FROM_ADDRESS`. Optional: `PASSWORD_RESET_TTL_MINUTES` (60), `PASSWORD_SETUP_TTL_HOURS` (72), `PASSWORD_RESET_MAX_PER_ACCOUNT_PER_HOUR` (3), `PASSWORD_RESET_MAX_PER_IP_PER_HOUR` (10). Railway Settings → Deploy → Custom Start Command: if one is set, it overrides the Procfile, so change it to the Procfile line (with `--proxy-headers --forwarded-allow-ips="*"`).
3. Optional rehearsal on a Neon branch `f1-test`: same commands as step 4 with that branch's direct string, plus `alembic downgrade 0016_enquiry_category` and `alembic upgrade 0017_password_reset` once more.
4. Migrate the primary from one PowerShell window in the repo root, using the direct (non-pooled) connection string. Commands are below this list.
5. Merge and push: `git switch main`, then `git merge --ff-only f1-forgot-password`, then `git push origin main`. Railway and both Vercel projects deploy from this push.
6. Live smoke test: see the steps in the owner's chat (`/health`, forgot/reset with a real mailbox, staff toast, Email log row Sent, response headers on `/reset-password`).

Commands for step 4:

```powershell
$env:DB_CHECK_URL = Read-Host "PRIMARY direct connection string"
$env:DATABASE_URL = $env:DB_CHECK_URL
Remove-Item Env:AUTOEDGE_TESTING -ErrorAction SilentlyContinue
backend\venv\Scripts\python.exe scripts\db_check.py > $env:TEMP\f1-before.json
Set-Location backend
.\venv\Scripts\python.exe -m alembic current                       # expect 0016_enquiry_category
.\venv\Scripts\python.exe -m alembic upgrade 0017_password_reset
.\venv\Scripts\python.exe -m alembic current                       # expect 0017_password_reset (head)
Set-Location ..
backend\venv\Scripts\python.exe scripts\db_check.py > $env:TEMP\f1-after.json
backend\venv\Scripts\python.exe scripts\compare_db_check.py $env:TEMP\f1-before.json $env:TEMP\f1-after.json
backend\venv\Scripts\python.exe scripts\post_migration_check.py   # expect "All checks passed."
Remove-Item Env:DATABASE_URL, Env:DB_CHECK_URL
```

Rollback:
- If the upgrade fails, nothing changed (one transaction).
- If the migration succeeded but the push has not happened, the old code keeps working. `alembic downgrade 0016_enquiry_category` also works while `password_reset_tokens` is empty.
- If the new code is live and broken, redeploy the previous Railway deployment and promote the previous Vercel deployments. The old code runs on the 0017 schema, so no database restore is needed.

### Known limits of F1

- The emailed link is a URL: it can appear in the email provider's click tracking and in the storefront host's access logs (Vercel) before the page removes it from the address bar.
- Deleting a whole customer (only possible without linked records) cascades to their reset rows (the FK is ON DELETE CASCADE as specified).
- Email bodies in the existing dark layout (not yet restyled to the tricolour theme).

## Earlier state — November 30, 2026 (UI overhaul finished on `ui-overhaul`; later merged into `main` as 005c6fc)

| Area | State |
|---|---|
| Branch | `ui-overhaul`, Phases 0–10 committed, **not pushed, not merged**. `main` is unchanged and is what runs live. |
| Backend | No backend change on the branch (`git diff main..ui-overhaul -- backend` is empty). Same API, same schema, Alembic head still `0016_enquiry_category`. Nothing to migrate. |
| Live | Unchanged since 2026-11-27 (see the next section). |
| Docs | Current UI rules: [UI_SPEC.md](UI_SPEC.md) section 0. Code layout: [UI_ORGANISATION.md](UI_ORGANISATION.md). Decisions per phase: [DECISIONS.md](DECISIONS.md). |
| Screenshots | `ui-shots/final/` (both apps, 390/768/1280, normal local DB) and `ui-shots/phase10/` (gitignored). Older per-phase folders were deleted on 2026-11-30. |
| Local data | Phase 10 changed nothing in the normal local DB (`autoedge_demo_local`; row counts checked before and after). All test records lived in a throwaway copy that was dropped. |

### Run locally

Local PostgreSQL first (after a reboot): `C:\pgsql\pgsql\bin\pg_ctl -D C:\pgdata\autoedge-test -o "-p 55432 -c listen_addresses=127.0.0.1" start`.

```powershell
# Backend on the local demo database (never the Neon URL from backend/.env)
Set-Location backend
$env:TEST_DATABASE_URL = "postgresql://autoedge_test@127.0.0.1:55432/autoedge_demo_local"; $env:PGTZ = "UTC"
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
# Staff portal (CORS allows only 5173 and 5174)
Set-Location frontend;   $env:VITE_API_BASE_URL = "http://127.0.0.1:8000"; npx vite --host 127.0.0.1 --port 5173
# Storefront (empty Cloudinary name: trade-in uploads never reach the real account)
Set-Location storefront; $env:VITE_API_BASE_URL = "http://127.0.0.1:8000"; $env:VITE_CLOUDINARY_CLOUD_NAME = ""; npx vite --host 127.0.0.1 --port 5174
```

The backend must not load `backend/.env` for local runs (see the memory note on the local demo environment); point it at the local database only. Logins (local): staff `admin@ / sarah@ / tom@ / rita@autoedge.com`, customer `demo2@example.com`.

### Run all checks

```powershell
node packages/sync.mjs --check                      # shared UI copies match packages/
Set-Location frontend;   npm test; npm run lint; npm run build    # Vitest in two time zones, 0 lint errors
Set-Location storefront; npm test; npm run lint; npm run build
Set-Location backend; $env:TEST_DATABASE_URL = "postgresql://autoedge_test@127.0.0.1:55432/postgres"; .\venv\Scripts\python.exe -m pytest -q
git diff main..ui-overhaul --stat -- backend        # must print nothing
```

Phase 10 browser QA (responsive + axe at 390/768/1024/1280/1440, Lighthouse, role checklist) ran against `vite preview` production builds and a throwaway copy of the local database; the scripts lived in the session scratchpad and are described in DECISIONS.md (November 30).

### Deploy (owner only, when the owner decides)

No database step. Merge `ui-overhaul` into `main` and push; Vercel rebuilds both frontends from `main` (staff Root Directory `frontend`, storefront `storefront`, existing `VITE_*` variables). Railway redeploys the unchanged backend. Then smoke-test both live sites (log in as a customer and as a manager, open a list, a detail page and a dialog). Rollback: revert the merge commit on `main` and push.

### Known limitations

- The staff "Verify showroom payment" step only appears for a non-wallet sale awaiting pickup; the storefront creates Demo Wallet purchases only and the local data has none, so that step was not exercised in Phase 10 (Record sale, pickups and refunds were).
- Sales recorded by staff (no deal) have no pickup or payment step in the backend; their row shows a note and a View link only (owner's choice, Phase 10 fixes).
- Backend: the monthly revenue endpoint returns the oldest 12 months once there are more than 12 (see DECISIONS, Phase 10 fixes).
- Customers can have at most 3 active test-drive requests (backend rule; the dialog shows the message).
- Storefront car photos depend on the stored image URLs; local demo data has few photos, so many cards show the placeholder.
- The car-detail Finance section shows the EMI figures without its own disclaimer; the full EMI calculator page has the "estimates for illustration purposes only … no real financing is available" note. Wording unchanged by request.
- Staff lists without an API total (customers, test drives, sales, commissions, workshop jobs, staff, restock, deals) load up to 1000 rows (staff 200) and page in the browser.
- Lighthouse (local production builds): every page meets the targets (numbers in DECISIONS.md, November 30). Mobile vehicle detail is the slowest page (about 86, LCP about 3.6 s on the simulated slow phone).
- axe "moderate" findings left as they are: top-bar text outside a landmark, car-card `h3` directly under the page `h1` on lists, two `section` landmarks with similar names on Home. No serious or critical findings remain.
- The staff card-list open buttons are named "Open <record>", which does not repeat every visible word of the card (Lighthouse "label in name" note; screen-reader use is fine).

## Earlier state — November 27, 2026 (redesign is live)

Still true for production; the UI overhaul above is not deployed.

| Area | State |
|---|---|
| Production database | Neon primary is at Alembic `0016_enquiry_category`. The owner migrated it on 2026-11-27 following docs/ROLLOUT.md and verified it with scripts/db_check.py, scripts/compare_db_check.py and scripts/post_migration_check.py. No rows were lost. After migration: deals 7, inventory_units 65, trade_acquisitions 1. |
| Live code | `main` at commit 2452221 is deployed on Railway (backend) and both Vercel projects (staff portal, storefront). The owner's live smoke test passed. |
| Credentials | The Neon password and the Brevo API key were rotated. A test email from Email Log was sent successfully with the new key. |
| Neon backups | Branches `backup-before-reconcile` and `pre-redesign-20261127`. |
| Workflow | Final, as described in REDESIGN.md and DECISIONS.md. Do not change it. |

### Next phase: UI/UX overhaul (no workflow changes)

**2026-11-28: Phase 0 done on branch `ui-overhaul` (not pushed).** Rules: [UI_OVERHAUL.md](UI_OVERHAUL.md). Concrete plan, tokens, page mapping, risks and six open decisions (D1-D6): [UI_SPEC.md](UI_SPEC.md). Baseline screenshots in `ui-shots/baseline/` (gitignored); reference images in `docs/ui refernce/` (gitignored, never commit). **Phase 1 (design foundation) done 2026-11-28 on `ui-overhaul`, not pushed:** shared `packages/` + `node packages/sync.mjs [--check]`, tokens/fonts/base styles, UI kit in `src/ui/kit`, central `apiDate.js` with Vitest in two time zones (not wired into pages yet; waiting for Neon `SHOW timezone`), dev-only `/__ui` gallery excluded from production. **Phase 2 (storefront shell) done 2026-11-28, not pushed:** top bar, sticky header with direct links and counters, full-screen menu, dark textured footer, route progress bar + page fade, scroll-to-top, skip link, font preload plugin. Pages keep their old dark look inside the new shell until their phase. Colour theme G (Italian tricolour: flag-red accent #B0101E, green stripe, white paper, near-black night; slanted buttons carry a green/white/red flag edge) applied 2026-11-28 in the token source; see DECISIONS.md. Logo: owner-supplied shield (docs/logo) as kit `Logo` in header, menu, footer, loader and gallery; favicons, touch icon and og placeholder in packages/ui-kit/brand. **Phase 3 (theme G finish, tricolour slanted button, Home rebuild) done 2026-11-28 on `ui-overhaul`, not pushed:** see UI_SPEC.md section 13; shared `CarCard` in packages/ui-kit; Home in `storefront/src/pages/public/HomePage.jsx` + `components/home/HeroSlider.jsx`; screenshots in `ui-shots/phase3/` (gitignored). Local hero testing used own rendered images in gitignored `local-assets/` served on 127.0.0.1:8099 and set only in the local demo DB. Button correction after Phase 3: the default primary `SlantButton` is the owner's split style; the three-band edge is `variant="tricolour"` (DECISIONS.md). **Phase 4 (Cars list) done 2026-11-28 on `ui-overhaul`, not pushed:** see UI_SPEC.md section 14 (sticky filter bar + mobile drawer with chips, shared CarCard grid with wishlist/compare/Buy now/restock, skeleton/empty/error states, slanted pagination, `cloudImage` helper with tests, route-effect scroll fix); screenshots in `ui-shots/phase4/` (gitignored). **Phase 4 fixes (2b427ab):** kit `CarImage` placeholder under every car photo, opaque filter bar. **Phase 5 (Car detail) done 2026-11-28 on `ui-overhaul`, not pushed:** see UI_SPEC.md section 15 (gallery + lightbox, sticky key-facts panel, mobile action bar, stacked sections, similar cars); screenshots in `ui-shots/phase5/` (gitignored). The legacy checkout, test-drive, enquiry and review forms are still in the old dark style (Phase 6). **Phase 5 fixes (ec07a84):** display prices (`formatDisplayPrice`), Colour, hidden thumbnail scrollbar. **Phase 6 (forms, modals, auth) done 2026-11-28 on `ui-overhaul`, not pushed:** see UI_SPEC.md section 16 (kit Dialog/Modal with reliable Esc, field components, Alert, Toast; reserve/test-drive/enquiry/review/confirm/compare bar/login/sign up restyled); screenshots in `ui-shots/phase6/` (gitignored). Phase 6 fixes: a wrong password in the reserve, purchase, service-booking or change-password calls now stays signed in and shows the form's message (`api/sessionExpiry.js`); test-drive success date shown once; light scrollbars (the dark band in the test-drive modal was the body's horizontal scrollbar). **Phase 6 fixes (31d10a7).** **Phase 7 (other public pages) done 2026-11-28 on `ui-overhaul`, not pushed:** see UI_SPEC.md section 17 (shared PageHeader; compare, EMI, service, trade-in, about, contact, 404 restyled); screenshots in `ui-shots/phase7/` (gitignored). **Phase 7 fixes (b6ce8cd).** **Phase 8 (account area) done 2026-11-28 on `ui-overhaul`, not pushed:** light account area, tab strip on phones, account dates through `utils/accountDates.js` (now on `apiDate.js`: Neon confirmed UTC; Reserve modal hold expiry too), car names via `components/account/VehicleSummary.jsx`; see UI_SPEC.md section 18 and DECISIONS.md. Screenshots in `ui-shots/phase8/` (gitignored). The local test PostgreSQL must be started with `pg_ctl -D C:\pgdata\autoedge-test -o "-p 55432 -c listen_addresses=127.0.0.1" start` after a reboot (it defaults to 5432). Start the storefront dev server for browser tests with `VITE_CLOUDINARY_CLOUD_NAME=` (empty) so trade-in uploads never reach the real Cloudinary account. **Phase 8b done 2026-11-28 (purchases, checkout, receipts + print, enquiry thread, reservation/test-drive cards, local-time review dates via `utils/localDates.js`); screenshots in `ui-shots/phase8b/`.** **Phase 8 fixes done (dialog footers, list error states, statement layout, lining numerals, one date format, page headers, service booking steps, thumbnails; see DECISIONS.md); screenshots in `ui-shots/phase8-fixes/`. Start the local backend with `PGTZ=UTC` so DB-filled times match Neon.** **Phase 9a (staff portal shell, login, dashboard, shared patterns, Vehicles) done 2026-11-29 on `ui-overhaul`, not pushed:** see UI_SPEC section 19 (page list with the 9a/9b split) and DECISIONS. Staff dev server: `VITE_API_BASE_URL=http://127.0.0.1:8000 npx vite --port 5173`; staff logins admin/sarah/tom/rita@autoedge.com (local). Screenshots in `ui-shots/phase9a/`. **Phase 9a fixes done 2026-11-29:** tables never scroll sideways (container-measured card list, `hideNarrow`, "View ›" on every row), money two decimals (whole dollars only on big stat cards), `ChartFrame` + `data-chart-ready`, `DetailList` with "—", "e.g." placeholders, dark sidebar scrollbar, drawer guarded below 1024px; rules for 9b in UI_SPEC 19.5. Screenshots in `ui-shots/phase9a-fixes/`. **Phase 9b (sales side) done 2026-11-29:** Today, Deals, Test drives, Sales and pickups, Record sale, Reservations, Commissions, Enquiries + thread, Customers + form on the kit (UI_SPEC 19.6, DECISIONS). New shared staff pieces: `FormField`, `Panel`, `Disclosure`, `TotalsList`, `utils/countdowns.js`, `utils/commissionTotals.js`. Local test data created by the 9b checks: test drive #5 confirmed, #2 declined, sale #5, reservation #1 cancelled, a reply on enquiry #6, customer #23 "Phase Nine Check". Screenshots in `ui-shots/phase9b/`. **Left for 9c:** Trade-ins + acquisition panel, Restock priority, Reviews, Workshop jobs, Service bookings, Email log, Staff (list, detail, form, technician), access-unavailable page. **Phase 9b fixes done 2026-11-29** (UI_SPEC 19.7; `utils/listText.js`; tables scroll with the page; faded disabled buttons). Screenshots in `ui-shots/phase9b-fixes/`. **Phase 9b fixes 2 done 2026-11-29** (Enquiries table at 1280, sale receipt error page, Today date checked with a temporary local test drive that was deleted afterwards); screenshots in `ui-shots/phase9b-fixes2/`. **Phase 9c done 2026-11-29:** every remaining staff page is on the kit (UI_SPEC 19.8, DECISIONS); screenshots in `ui-shots/phase9c/`. Local data left by the 9c checks: service booking #1 confirmed with technician Tom (backend created workshop job #1), trade-in #2 moved to Under Review, and the emails those actions queued; everything else was restored (review #10 shown again, Tom's specialty back to Mechanic, test part removed, staff account #9 deleted). **Phase 9c fixes done 2026-11-29** (UI_SPEC 19.8.1): CSS table/cards rule, pagination on every list, staff form inline validation, technician pre-selection fix; screenshots in `ui-shots/phase9c-fixes/`. Checks ran on a throwaway copy of the local DB that was dropped afterwards. **Phase 10 (QA and polish) done 2026-11-30; see the current state at the top.**

Complete visual and usability overhaul of the storefront and the staff portal. Business rules, API contracts and the database schema stay as they are. Known issues to fix in that phase:

1. **Timestamps are 5 hours off for users in UTC+5.** The API returns naive UTC datetimes and the frontends parse them as local time. This affects the storefront, the staff portal and the Email Log.
2. **The deal page shows two back links.**
3. **Reservation cards show "Vehicle #N"** with no car name or image.

The November 26 plan below is complete and kept as history.


## Claude session, November 26 — owner's seven-step plan (complete, now live)

Work was done on branch `redesign-local`; the owner merged it into `main` and released it on 2026-11-27. The owner confirmed the redesign workflow is final; commissions for assisted deals, the 20% pre-pickup refund, deals, units, trade acquisitions, Today and the outbox are by design. Safety rules are in CLAUDE.md. Tests use only `TEST_DATABASE_URL=postgresql://autoedge_test@127.0.0.1:55432/postgres` (owner's local server, binaries in C:\pgsql\pgsql\bin).

Local demo data for browser checks: database `autoedge_demo_local` on the same local server, migrated to head and seeded with seed.sql plus storefront_seed.seed() through a wrapper that disables load_dotenv (the seed script otherwise loads backend/.env). Run the backend with AUTOEDGE_TESTING=1 and TEST_DATABASE_URL pointing at that database so .env is never read and email is off.

| Step | Status | Evidence |
|---|---|---|
| 0. Checkpoint branch | Done | Commit 0df96d0 on redesign-local holds the whole Codex working tree. Secret scan of the diff found nothing. |
| 1. Full suite + two PostgreSQL bugs | Done | 192 passed, 7 warnings, on local PostgreSQL. Service cancellation writes txn_type `Refund` and new technicians default to `General`, allowed by 0016. Both regression tests now assert the stored values directly. |
| 2. Migration round trip and schema comparison | Done | New tests in backend/tests/test_deal_migration.py: 0005 plus the four model-shaped empty strays -> head -> 0005 -> head. The 0005 catalog (columns, indexes, constraints, triggers, views, functions) is identical after downgrade and head is identical after re-upgrade. Model comparison leaves only eight reviewed naming differences (ACCEPTED_MODEL_DIFFERENCES); any new drift fails the test. 0016 downgrade no longer fails when technicians use General: the old rule is re-added NOT VALID and validated when no General row exists. scripts/db_check.py reviewed: read-only repeatable-read transaction, SELECT only; it now also reads DB_CHECK_URL. 13 migration tests passed. |
| 3. Restore bank flip card | Done | BankCard.jsx flips with a real button (keyboard), shows demo CVV and PIN help on the back, eye button reveals the full number from GET /store/bank/sensitive. BankPage has a 'Where your PIN is needed' panel at #card. Shared PinHint links there from reservation checkout, Buy now and service booking (replaces the dead 'View card details' link). New tokens --color-card-front/-end keep white text above 7:1. Two endpoint tests in test_store_posts.py (owner-only, summary never carries full number). Headless Chrome on local demo data: front, back, eye toggle, deposit shown as -Debit, no overflow at 390px, no console errors. |
| 4. Enquiry categories | Done | backend/app/core/enquiry_categories.py holds the list and role rules. Store POST accepts `category` (422 outside the list; default Vehicle/Price for car or purchase threads, else General), GET /store/enquiries/categories. Staff list/detail/reply/update filter by role category or personal assignment (404 otherwise), `?category=` filter, PUT can recategorise. Today routes unclaimed threads to the category's role and shows 'Category · Subject'. Deal timeline labels threads by category and hides threads the staff member cannot see; linking a General thread to a deal makes it Vehicle/Price. Purchase conversations are Vehicle/Price. Storefront form has a required topic select; both portals show category badges; staff thread page can change category. Four new tests plus the updated access test; full suite 200 passed. Headless Chrome: sarah sees Vehicle/Price+Finance, rita Service, admin all, Today shows 'Finance · …'. |
| 5. Leftovers | Done | Contrast: the single accent blue failed both ways (white on fill 3.6:1, blue text on tinted panels 4.2-4.4:1). Split into `accent-blue` #7399FF for text and `accent-blue-strong` #285BCF / `-strong-hover` #214BA9 for filled controls in both apps (59 files, also fixes the staff portal's undefined `hover:bg-accent-blue-hover`); staff `status.sold` #A78BFA. A canvas-based WCAG audit (headless Chrome) of 24 key pages in both portals reports no text under 4.5:1 (3:1 large). BackButton added to every storefront page except Home. Car page wishlist shows the API or network error inline via utils/errors.js. README: live URLs, 32 tables, ER diagram with the five new tables, database features. DEPLOYMENT_GUIDE sample key replaced by a placeholder. database/seed.sql staff hash now matches its documented demo password (tests/test_seed_files.py). Full suite 201 passed; both builds and lints pass. |
| 6. docs/DEMO.md | Done | Three stories with exact clicks per role and the car/money/next/commission columns. All three were run against the local API on a freshly rebuilt demo database: self-service (no commission), assisted after test drive (Sarah $497.50 Pending, same deal number from drive to pickup), reserve + trade-in + walk away (refund 90% of deposit, deal Cancelled). Added the missing storefront link "Trade in your car towards this one" on the car page (opens /account/trade-ins/new?target=ID, which already existed but had no link) and a "Trading towards" note on the form; checked in headless Chrome. |
| 7. docs/ROLLOUT.md | Done | Owner-only commands: credential rotation, Neon test branch, db_check before/after, alembic upgrade head, compare and post-migration checks, local smoke test against the test branch, production with backup branch and paused backend, then merge redesign-local into main and push, live smoke test, rollback table. New read-only helpers scripts/compare_db_check.py and scripts/post_migration_check.py. Rehearsed locally on a 0005 copy with data and the four empty strays: no rows lost, all checks passed. Confirmed that a session DATABASE_URL overrides backend/.env (tested with a fake .env in a scratch folder). |


## Local schema reconciliation — current checkpoint

November 24. The owner requires repository-only evidence and disposable local PostgreSQL verification. All prior remote repair plans are superseded. The recorded four tables map to inventory_units and deals (0006_units_and_deals), sales_assistance (0009_sales_assistance), and trade_acquisitions (0010_trade_acquisitions). No remote connection was made in this session. Next verify the test database guard, migration round trip and read-only inspector before release.

The pytest guard now checks TEST_DATABASE_URL before collection, pins loopback, and disables dotenv for test application and migration processes. An unconfigured collection exited with the required refusal. The guard and four-stray fixture passed 16 focused tests on the new loopback PostgreSQL cluster. The rehearsal inspected the catalog with scripts/db_check.py, kept the sentinel customer unchanged, repeated upgrade at 0006, downgraded to 0005, re-upgraded to 0006 and then reached head. Removed an additional import-time reservation seed. All 190 then-current tests collected against an unused loopback port with no server. An external-host URL was rejected before collection. The first full PostgreSQL run had 186 passes and four failures. The expiry fixture used a nonexistent stock reason, service refunds used an unsupported ledger type, and the portal defaulted technicians to a specialty rejected by the database. Corrected the fixture and refund type and extended the specialty constraint in 0016. All four focused service/technician regressions passed, and the guard/expiry set passed 23 tests. Each populated-stray case rolled back at 0005 with its sentinel preserved. The full suite rerun is the remaining check.

## Connected workflow follow-up

Resume here first. Preserve the ten earlier redesign steps below. Work locally with disposable records.

1. Verified. Migration 0012_email_render stores template inputs. The outbox worker renders on delivery and retry. Notification HTML, including fallback text and links, is rendered in the delivery session. An injected template failure left a cancelled booking and its refund intact. All four targeted cancellation/email tests passed.
2. Implemented migration 0013, vehicle-specific interest capture, both deal history endpoints/pages, purchase/hold reuse and account-scoped access. Nine targeted checkout, attribution, drive and trade tests passed, including buyer and staff history and cross-account denial. General enquiries can be explicitly attached to the correct customer’s deal. Confirmed on both portals in Chromium. Historical backfill is covered by the final PostgreSQL migration check.
3. Verified. The storefront fetches a signed ten-minute quote with exact expiry, deposit and cancellation refund. Successful payment opens the numbered deal and checkout. Five targeted checkout/assistance tests passed, including tamper rejection and exact persisted deadlines. Storefront production build passed.
4. Verified on SQLite. Migration 0014 introduces a private physical unit at intake. Staff record the document reference, VIN, odometer, condition check, verifier and approved terms version. Publication attaches that same unit to the retail listing. Legacy intake can be rechecked. Five trade/showroom tests passed, including credit, standalone payment, excess at pickup and intake-to-listing unit identity.
5. Verified locally. Today shows the responsible staff member, action and record. Related modules have permission-filtered navigation tabs. Completed sales show the earned commission and its evidence. Garage, wallet, conversations and notifications link to the deal. Earlier acquired vehicles without ownership checks appear in the intake-verification queue. Resale assignment requires both inventory and trade-in editing access.

**Final local verification, November 24.** All 171 backend tests passed with seven warnings on disposable SQLite and loopback PostgreSQL. The three focused trade-in cases also passed after refining the legacy-intake queue. Both production builds passed; Vite reports a staff bundle-size warning. Chromium verified a customer linking an earlier general enquiry to the reserved deal, staff opening the same deal, cash and wallet purchases, commission on the sale, pickup, garage booking, trade-in withdrawal before intake, physical intake, standalone settlement and resale on the storefront. The 390-pixel vehicle page fit the viewport.

**Earlier redesign checkpoint.** The local workflow implementation was verified. For database reconciliation use the current checkpoint at the top of this file. Production release and live Brevo delivery verification remain pending.

### Remote database incident and rollout hold

**Historical preflight.** The current owner instruction and local-only checkpoint above supersede the proposed remote archive operation.

On November 24, the first full test invocation collected application modules before the fixtures selected SQLite. The five schema-reset transactions on the configured remote PostgreSQL database failed on a dependent catalog view. Other collection fixtures invoked SQLAlchemy create_all on the cached engine. No test body executed during that invocation. Subsequent read-only metadata checks found Alembic at 0005_staff_portal with four unexpected tables: deals, inventory_units, sales_assistance and trade_acquisitions. Each contained zero rows. Existing enquiries and email_outbox lacked the redesign columns; the new inventory and acquisition tables contained 0014-era fields. The remote database was not migrated, repaired or stamped. Its exact prior schema has not been independently reconstructed.

Do not run the deployment commands below on that database as it stands. Reconcile against a pre-run backup or point-in-time branch first. Use a disposable copy for rehearsals. The owner must authorize any remote schema repair. The guarded rehearsal at backend/database/rehearse_0005_reconciliation.sql archived the four empty tables on a disposable reconstruction and preserved revision 0005. The subsequent upgrade to 0015_deal_activity passed. The script was never run against the remote database. All subsequent business submissions and migration tests ran on disposable databases.

## Earlier ten-step redesign

The earlier build sequence and acceptance criteria are in [REDESIGN.md](REDESIGN.md). Resume from the connected workflow checkpoint above.

- Completed the redesign plan and resume protocol.
- Step 1 complete locally. Updated backend/app/services/test_drive_service.py to compare showroom slots consistently in UTC and use cancellation-specific notifications. Updated backend/app/services/service_booking_service.py to send the service cancellation notification with its cancellation text. Updated storefront/src/pages/public/EmiPage.jsx to retrieve all public catalog pages in batches of 50.
- Verification: two API regressions in backend/tests/test_staff_portal.py passed on disposable SQLite, including a second cancellation and the persisted refund receipt. Storefront production build passed. EMI pagination logic passed mocked catalogs of 0, 50, 51 and 123 vehicles.
- Step 2 implemented locally. Migration 0006_units_and_deals preserves available quantities, allocates one unit per held or sold car, links each converted reservation to its sale, and leaves all VINs unverified. Closed holds retain their deal with no allocated car. Old completed sales retain their existing garage and commission records. Pending sales acquire a unit on completion. Active paths for holds, cancellations, expiry, staff sales, inventory adjustments and the storefront seed now maintain these links.
- Step 2 verification passed on disposable loopback PostgreSQL 18.7. tests/test_deal_migration.py covers an ambiguous ownership rollback, populated upgrade, downgrade/re-upgrade, reconciliation and completing a migrated hold on its original unit. SQLite staff-sale checks cover garage deferral. Later full-suite runs include the updated fixture cleanup.
- Step 3 complete locally. Migration 0007_wallet_purchase, purchase_service.py and the store purchases routes connect Buy now and Complete purchase to the demo wallet. Both portals build. The backend suite passed 157 tests including two PostgreSQL last-unit races (two buyers and a simultaneous retry), failed charge rollback, verified deposit reconciliation, receipt ownership, pickup and refund. An additional targeted expired-checkout regression passed. Staff build reports a bundle-size warning.
- Step 4 complete locally. Migration 0008_showroom_receipts, showroom_service.py, the staff Sales page and My purchases now share one enquiry thread per purchase, a pickup deadline, verified cash and lender funding, and an outstanding balance. Staff-recorded sales require full-payment evidence before handover. Returning a paid trade-in requires both the customer's agreement and manager confirmation of the physical return before refund and stock release. The full suite passed 160 tests including disposable PostgreSQL migration and race checks. Both production builds passed. Headless Chrome on local disposable data verified mobile Buy now through login, wallet payment, receipt, messages and garage, plus desktop staff cash sale, payment verification, pickup scheduling and VIN handover.
- Step 5 implemented locally in 0009_sales_assistance, sales_assistance.py, sales and commission handling, and the staff Today page. Recording a walk-in or linking a matching staff conversation or completed test drive assigns one active owner before payment. The next matching sale consumes the evidence. Pickup pays that owner once. A repeat purchase requires new evidence. Today filters pickups, cancellation approvals, test drives, service appointments and enquiries by staff role and module access. All three qualifying paths passed targeted integration tests, including permission checks, a repeated pickup and a second unassisted sale. Staff production build passed.
- Step 6 implemented locally. Migration 0010_trade_acquisitions, staff AcquisitionPanel and customer Trade-ins implement an unpublished draft on acceptance, inspection, versioned customer approval, verified intake, checkout credit, and resale publication after collection. Standalone resale requires physical intake and a manager-recorded payment reference for the entire value. Agreed excess payment requires a separate receipt at pickup. These are records of separate payments, outside the demo wallet. Five targeted trade-in/payment cases passed, including standalone acquisition, excess, and bilateral cancellation. The Step 9 suite subsequently passed with both settlement branches included.
- Step 7 implemented locally. The staff sidebar groups permitted modules under Sales, Inventory, Service, Customers and Administration, with Today as the landing page and a module search. Today includes trade-in and workshop tasks. A local browser verified the Today pickup deep link, module search and checkout/handover flow after navigation changed.
- Step 8 complete locally. Catalog, wishlist and comparison link to checkout or restock according to stock. Filter values follow the URL, the catalog restores scroll after loading, and the wallet shows the balance and last four digits without fetching full card details. Purchase notifications, wallet activity and enquiry threads link to individual receipts. The storefront built. Local Chrome passed catalog search, keyboard compare, restock links, wishlist, checkout/login return, messages, cash payment and VIN handover. Vehicle detail fit a 390px viewport.
- Step 9 complete locally. Garage cards link to car-specific booking, history and purchase receipts. Workshop status and assignment update the booking in the same transaction. Cancellation uses the appointment refund ledger. Receipts include technician, parts, workshop charges and wallet refund. Staff can record parts from the job form. Purchase and service history survive garage edits. Migration 0011_workshop_status keeps in-progress appointment slots reserved. Both builds passed; the full backend suite passed 168 tests with seven warnings, including disposable PostgreSQL. Both same-car workshop regressions passed again after adding parts validation.
- Step 10 complete locally. All 169 backend tests passed with seven warnings against disposable test databases. PostgreSQL checks covered ambiguous ownership rollback, populated migrations through 0011, workshop downgrade/re-upgrade and slot protection, and concurrent purchases of the last unit. Both production builds and both lint commands completed. The staff bundle still triggers Vite's size warning. Local Chromium passed mobile/desktop checkout, assisted commission at pickup, accepted trade-in followed by declined inspection with no custody or listing, garage-to-booking preselection, catalog loading/empty/error/retry, comparison, filter and scroll restoration, and keyboard focus return in both portals. The workshop API tests covered completion, parts, receipts, cancellation and refunds.
- All ten redesign steps are complete in the local working tree. The next owner action is staging migration and coordinated deployment as described below. Production and live Brevo delivery remain unverified.
- AGENTS.md directs future build sessions to this checkpoint first.
- Owner approved two further rules. A manager-approved cancellation of a fully paid purchase before pickup refunds 20% of the total actually paid into the demo wallet and releases the unit. For excess verified trade-in credit, require separate settlement agreed by the customer and manager before completion. The backend suite at the step 2 checkpoint passed 152 tests including the PostgreSQL migration test.
- The owner clarified that a pre-pickup cancellation involving an acquired trade-in refunds 20% of cash and wallet payments and returns the trade-in. Both parties must agree before either vehicle is released. One salesperson owns a deal before payment. A recorded sale-related conversation, completed test drive or walk-in appointment qualifies. Pay that owner at pickup.

### Owner deployment for the redesign

Superseded on November 26 by [ROLLOUT.md](ROLLOUT.md), which adds a test branch, snapshots, consistency checks and rollback. The text below is kept for history.

The current local Alembic head is `0016_enquiry_category`. The older deployment sections below describe previous releases. Back up the intended PostgreSQL database and run the following from the repository root against a staging copy first. Use the backend environment for the intended database.

```powershell
Set-Location backend
.\venv\Scripts\python.exe -m alembic current
.\venv\Scripts\python.exe -m alembic upgrade 0016_enquiry_category
.\venv\Scripts\python.exe -m alembic current
```

Confirm the final revision, then deploy the matching backend, staff portal and storefront together. The redesign uses the existing environment variables. On staging, check one wallet checkout, VIN handover and garage receipt, then a paid trade-in and a service booking. If migration reports ambiguous historical sale/reservation ownership, reconcile the identified record using the original receipts and rerun. Once new transactions exist, use the backup to recover if rollback would discard purchase or trade-in evidence.

Live Railway email delivery still requires a deployed manager send from Email Log. Browser verification uses local Chromium with disposable records. Separate acquisition and excess payments require staff to enter evidence of payment. The demo wallet does not execute those external transfers.

## Brevo delivery investigation

The backend already posted to `https://api.brevo.com/v3/smtp/email` with the `api-key` header. Its configuration check trimmed the key and sender address only to test whether they contained a value. The actual request used the original strings. Surrounding quotes could therefore reach Brevo as part of the key. Whitespace or newlines could also make HTTPX reject the header before a response. An empty key took the Skipped path. The exact credential seen by the running Railway deployment has not been verified.

The backend reads `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM_ADDRESS`, and `EMAIL_FROM_NAME` (default `AutoEdge`) when the process starts. All four are now trimmed of outer whitespace and matching surrounding quotes. The Brevo request sends the cleaned key, JSON Content-Type and Accept headers, sender name and address, recipient name and address, subject, and HTML content. The recipient address doubles as the display name for a test email. Customer notifications use the customer's name when available.

After deploying these changes or updating variables on the Railway **backend service**, open **Staff → Email Log**, enter a deliverable address, and choose **Send test email**. This manager action calls `POST /api/v1/email-log/test` with `{"to":"recipient@your-domain.com"}` and records the attempt in the outbox. The HTTP status mirrors the provider response. The panel displays its status and body, including a Brevo message ID on acceptance. When the provider was never reached, the panel shows the local reason. Existing test-domain suppression applies.

For a repeated 401, compare the normalized key length and first eight characters in the backend failure log with the locally working key. The prefix and length can reveal a mismatch but cannot identify the full key. Keys eight characters or shorter have their prefix withheld. The outbox stores the complete HTTP failure body with credential echoes redacted. An earlier bug in the staff Retry API client was also fixed. This change needs no database migration or new Railway variables.

Local verification passed all 149 backend tests with seven warnings. Five new provider-mocked cases covered request construction, quoted and padded Railway-style values, recipient names, manager access, 201 acceptance, 401 rejection, redaction, long error bodies, and local failures without a provider response. The staff frontend build and lint passed. The build retains its bundle-size warning. Live Railway delivery is pending deployment and a manager test.

## Staff portal follow-up

Updated 2026-11-22 PKT. The staff-portal changes are local. See decisions 24–33 for the original causes, access rules, and rollout.

| Area | Completed work |
|---|---|
| A. Layout and service jobs | All protected staff routes share the sidebar and top bar. Forms and detail dialogs use Back. Route rendering failures get a recoverable panel. The service form loads real vehicle, customer, and technician summaries from the backend. |
| B. Vehicle inventory | Server-side multi-word search, stable sorting, existing page size, and a Reserved filter and Reserved: N badge based on unexpired active holds. |
| C. Reservations | Startup and three-minute worker, lazy expiry, committed stock and refund ledgers, notification, and elapsed-deadline labels. |
| D. Customers | Storefront-enabled customer creation, password setup or reset, and manager deactivation or history-protected deletion. |
| E. Trade-ins | Scrollable details, interactive photo lightbox, and offer status, amount, and expiry. |
| F. Reviews | Full review dialog and Hide/Show. |
| G. Enquiries | Correct staff API paths, visible request errors, complete thread, and working reply. Managers see all. Eligible flagged staff see all with their configured module permissions. |
| H. Email log | Skipped status, provider banner, error expansion, and manager retry. |
| I. Staff | Add, edit, activity, enquiry switch, password reset with forced change, and deactivation or history-protected deletion. Technician profiles include skills, working days and hours, rate, photo preview, and upcoming bookings. |

### Local verification

- The complete backend suite passed all 144 tests with seven warnings. It includes 16 new staff-portal regression cases. Windows installs now declare the IANA time-zone data used for technician booking dates.
- Headless Chrome signed in to the local production build and verified the sidebar, header, and title on all nine reported pages. It created a service job with PostgreSQL-backed vehicle, customer, and technician choices, checked the Reserved badge, moderated a review, and exercised the trade-in photo viewer. A deliberately malformed form response produced the Back/Reload panel, and sidebar navigation recovered.
- PostgreSQL upgrade through 0004 and 0005, known missing-provider failure conversion, downgrade to 0004, and re-upgrade passed.
- Two concurrent local PostgreSQL expiry transactions refunded 90% once, wrote one movement and notification, and restored stock. The vehicle status trigger stayed in use.
- The same local PostgreSQL installation served the service form's dropdown data and accepted a service job with real IDs.
- The frontend and storefront production builds passed. Staff frontend lint reported no errors. Vite reported the existing staff bundle-size warning.

### Owner deployment

Run the following from the repository root in PowerShell with the intended Neon database URL configured for the backend. Apply the migration before deploying the backend and staff portal.

```powershell
Set-Location backend
.\venv\Scripts\python.exe -m alembic upgrade 0005_staff_portal
.\venv\Scripts\python.exe -m alembic current
```

The expected revision is 0005_staff_portal. It adds staff access and session fields, technician profile fields, customer status, an active-reservation lookup index, and the Skipped email status. The email error_message column already existed. Migration 0003's older test-drive constraint lookup was corrected for fresh installs.

No new Railway variables are required. Optional email delivery uses EMAIL_PROVIDER (brevo or sendgrid), EMAIL_API_KEY, and EMAIL_FROM_ADDRESS. When configured, EMAIL_FROM_NAME and EMAIL_SUPPRESS_DOMAINS retain their existing behavior.

The original local Staff and Commissions pages already mounted PageWrapper. The shared route layout now covers both, and the cause of their earlier deployed appearance could not be reproduced locally.

The deployed manager session, the reported production rows, and live email provider delivery remain unverified. Local testing used only throwaway data.

---

## Storefront handoff from 2026-11-21
Last updated: 2026-11-21 20:20 PKT by Antigravity session
Current phase: Post-P48 hotfix — status: COMPLETE

## Done
- P30: DB schema — 19 new tables, Alembic migration, storefront_schema.sql — key files: `backend/alembic/versions/`, `backend/database/storefront_schema.sql`
- P31: Storefront React scaffold — Vite + Tailwind v4, dark theme, routing, auth context — key files: `storefront/`
- P32: Storefront seed data — 8 new vehicles (expanded to 22 total via team decision), service types, technicians, 3 demo customers — key files: `backend/database/storefront_seed.py`
- P33: Customer auth — signup, login, profile, check-email, JWT with scope:"customer" — key files: `backend/app/api/routes/store/auth.py`, `backend/app/api/routes/store/account.py`
- P34: Public catalog — `/api/v1/public/catalog` with filters, search, sort, pagination, `v_vehicle_catalog` view — key files: `backend/app/api/routes/public/catalog.py`
- P35: Storefront pages — Home, Cars, CarDetail, Compare, EMI, Service/Trade-in info, About, Contact — key files: `storefront/src/pages/public/`
- P36: Wishlist, notifications, bank — CRUD endpoints + React pages — key files: `backend/app/api/routes/store/bank.py`, `storefront/src/pages/account/BankPage.jsx`
- P37: Reservations — reserve with 10% deposit, cancel with 10% fee, auto-expire, receipt, idempotency — key files: `backend/app/services/reservation_service.py`
- P38: Stock movements + trigger — `stock_movements` table, PL/pgSQL trigger on vehicles.status — key files: `backend/app/models/stock_movement.py`
- P39: Test drives — customer request, staff confirm/decline, 48h auto-expire — key files: `backend/app/api/routes/store/test_drives.py`
- P40: Enquiries — threaded inbox, customer + staff messages, `handles_enquiries` flag — key files: `backend/app/api/routes/store/enquiries.py`
- P41: Restock requests — customer request, staff restock, notify requesters — key files: `backend/app/api/routes/store/restock.py`
- P42: Reviews — one per car per customer, verified badge, moderation — key files: `backend/app/api/routes/store/reviews.py`
- P43: Trade-ins — submit with Cloudinary photos, offer, accept/reject, 7-day expiry — key files: `backend/app/api/routes/store/trade_ins.py`
- P44: Service bookings — book with technician/time, confirm, link to service job — key files: `backend/app/api/routes/store/service_bookings.py`
- P45: Notifications + email — in-app notifications, email_outbox, Brevo/SendGrid/none — key files: `backend/app/services/email_service.py`
- P46: Staff dashboard integration — Reservations + Staff nav items, ReservationsStaffPage — key files: `frontend/src/pages/reservations/ReservationsStaffPage.jsx`
- P47: Hardening — 99 tests (cross-token, ownership, expiry), accessibility pass, 375px layout — key files: `backend/tests/test_cross_token.py`, `backend/tests/test_ownership.py`, `backend/tests/test_expiry.py`
- P48: README, HANDOFF, DECISIONS — COMPLETE
- Post-P48: Showroom expanded from 16 → 22 vehicles (Decision #19). 6 new cars added: Toyota Fortuner, Ferrari 488 GTB, Mercedes-Benz C-Class C200, BMW M4 Competition, Porsche 918 Spyder, Suzuki Swift. Photos for new cars are manual (teammates will add later). fetch_vehicle_images.py has MANUAL_PHOTO_CARS skip list.
- Post-P48 hotfix (Decision #22): Trailing-slash 307 fix on 5 POST routes (reviews, enquiries, test_drives, trade_ins, restock). BankCard 3D flip with `/store/bank/sensitive` endpoint. NotificationContext for unified unread count. Compare page Remove/Clear working. EMI vehicle dropdown. CarDetail sticky fix + wishlist toggle. BackButton components in both apps. 12 new tests (111 total).
- Vehicle image fix (Decision #23): `PUT /vehicles/{id}/images/bulk` atomic endpoint. `VehicleResponse` now includes `images[]`. Staff form rewrite: loads existing images on edit, thumbnail previews, inline edit/delete/reorder/make-main, auto-adds pending URL, URL validation, max 8, transactional save via bulk endpoint. Storefront `CarDetailPage` prepends `main_image_url` as first gallery image. 17 new tests (128 total).

## Half-done / in progress
- None — all phases complete

## Next step (do this first after the re-check)
- Create the second Vercel project for storefront (manual — user must do this)
- Add `STORE_BASE_URL` and storefront Vercel URL to Railway `CORS_ORIGINS` (manual)
- Run `python database/storefront_seed.py` against Neon if not already seeded
- Run the FINAL CHECKLIST from spec section 18

## Not done yet (in order)
- Nothing — all phases complete, showroom expanded to 22 vehicles

## Waiting on the owner
- Vercel: create second project (Root Directory `storefront`, Framework Vite, env vars)
- Railway: add storefront URL to `CORS_ORIGINS`, set `STORE_BASE_URL`
- Cloudinary: create unsigned upload preset `autoedge_tradein` (if trade-in photos needed for demo)

## Re-check first (the new session runs these before any new work)
- [x] `pytest tests/ -v --tb=short` → 128 passed (99 original + 12 post-P48 + 17 image tests)
- [x] `cd storefront && npm run build` → 0 errors
- [x] `cd frontend && npm run build` → 0 errors
- [ ] README.md has ER diagram, demo logins, DB features list
- [ ] docs/DECISIONS.md and docs/HANDOFF.md exist

## Known problems and workarounds
- Staff frontend chunk size warning (944KB) — pre-existing from P01-P29, not critical for demo
- Pexels API keys paused — script now supports Wikimedia Commons + Unsplash fallbacks. 6 new cars skip image fetch (MANUAL_PHOTO_CARS). Fallback gradient + car icon shown when no images.
- Email sending requires Brevo/SendGrid setup — `EMAIL_PROVIDER=none` logs only (default)

## Setup facts (names only, never secret values)
- Env variables already set locally: `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS`, `SHOWROOM_TIMEZONE`, `DEMO_STARTING_BALANCE`, `EMAIL_PROVIDER`, `STORE_BASE_URL`
- Railway env vars needed: `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS` (must include `https://autoedge-three.vercel.app,https://autoedge-storefront.vercel.app`), `STORE_BASE_URL` (the storefront Vercel URL), `SHOWROOM_TIMEZONE` (defaults to `Asia/Karachi`), `EMAIL_PROVIDER` (defaults to `none`), `DEMO_STARTING_BALANCE` (defaults to `50000.00`)
- Where things live: spec `AUTOEDGE_STOREFRONT_SPEC.md`, answers `docs/DECISIONS.md`, seed `backend/database/storefront_seed.py`
