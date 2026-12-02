# AutoEdge UI specification

Status (2026-11-30): **the UI overhaul is complete** (Phases 0–10 on branch `ui-overhaul`, not merged). Section 0 below states the rules that apply today. Sections 1–19 are the record of how each phase was planned and built; where an older section disagrees with section 0, **section 0 wins**. How the code is organised: `docs/UI_ORGANISATION.md`.

Branch `ui-overhaul` from `main` (def9aa1). Baseline screenshots were taken in Phase 0; the final set is in `ui-shots/final/` (gitignored).

---

## 0. Current rules (authoritative)

**Design system.** One light theme for both apps: tokens and base CSS in `packages/ui-tokens`, components in `packages/ui-kit`, copied into each app by `node packages/sync.mjs` (`--check` must pass). Playfair Display for display headings (lining numerals, never tabular), Inter for everything else (tabular figures only for numbers in tables and money). Accent red #B0101E, ink #1A1A1A, white paper, night #0A0A0B; focus ring blue #1F6FEB on every interactive element. Slanted buttons (split primary, outline) are the main actions; disabled buttons are faded (opacity 0.45, not-allowed cursor, aria-disabled). The `/__ui` gallery is dev-only.

**Pages.** Every page has exactly one h1 (PageHeader: small section label, serif title, short description, primary action on the right, under the title on phones). Staff portal: night sidebar (drawer below 1024px, never mounted at 1024+), white top bar with the section title as plain text, skip link to `#main`. Storefront: sticky header, skip link, dark footer.

**Lists (staff).** Kit DataTable. Table or card list is a CSS container rule: table when the list area is at least 880px wide (1280 with the sidebar), cards below; `hideNarrow` columns hidden under 1100px. No sideways scroll, no inner scrollbar (the page scrolls, the header sticks under the top bar). Rows that open something end with "View ›" and open with Enter. Long text is cut with "…" and shown in full on hover; emails never break mid-word. 10 rows per page on every list with "Showing 11–20 of 25 things" and page buttons (`ListFooter`); server-side paging where the API returns a total, browser-side (`pageSlice`) where it does not. Filters and searches return to page 1. Sort uses selects where columns were merged.

**States.** Loading: skeleton rows or a spinner with text (no blank flash). Empty: first-time text without a search/filter; "No <things> match your search." / "No <things> match this filter." with one. Error: "<Things> could not load. Please try again." with Retry, shown instead of the content (never with an empty state, never raw technical text; count lines hidden). Detail pages keep their heading and Back link in the error state. An expired session (401) signs out and goes to the login page with "Your session has expired. Please sign in again."; after signing in the user returns to the page (`utils/loginReturn.js`). A staff role that opens a module it cannot use goes to its home page with the notice "You don't have access to that page, so you were taken to your home page."; an account with no modules sees the access-unavailable page.

**Forms.** Labels above fields (associated), red "*" for required, "e.g." placeholders, inline errors with an icon under the field (no browser bubbles where a form validates in code), red border on invalid fields, first invalid field focused. Money inputs show two decimals after leaving the field. Selects that depend on loaded options are filled only after the options load. Dialog and form action rows: Cancel (outline) + primary; stacked with the primary on top below 480px, side by side and sized to content from 480px.

**Dialogs.** Kit Modal on the native `<dialog>` (focus moves in, stays trapped, Esc closes, focus returns to the opener): centred, at most 85vh with the body scrolling from 640px, a bottom sheet on phones. Destructive actions keep their existing confirmation; the destructive button is red.

**Money and dates.** Money with two decimals ("$497.50"); whole dollars only on big stat cards ("$77,400"). Dates through `apiDate.js` / `displayDates.js` (API times are UTC, shown in local time): "Nov 28, 2026", "Nov 28, 2026, 4:53 PM", times "9:00 AM"; a bare YYYY-MM-DD inside backend text is shown as "Dec 3, 2026". Customer test-drive and service-booking dates are sent as the local calendar day (never `toISOString()`).

**Status.** Status and priority badges always carry an icon, text and colour (contrast at least 4.5:1); star ratings have the text "4 out of 5 stars". "—" for every empty value.

**Touch and keyboard.** Every control is at least 44px tall at phone width (links in running text excepted); compact table-only controls may be smaller from 880px. Decorative numerals (section numbers, the 404) are CSS content (`.ae-deco` with `data-ae-deco`), not text. No control inside another control (a card's open button holds no links). Both apps start with a skip link to the main content.

**Images.** Cloudinary URLs are built with automatic format and quality and a width; below-the-fold images are lazy; the first hero image is eager. No asset, logo, name, photo or text from the design reference was copied (credit on the About page and in the README).


## 1. What existed before the overhaul (inventory, Phase 0)

### 1.1 Styling

| | Storefront (`storefront/`) | Staff portal (`frontend/`) |
|---|---|---|
| Framework | React 19 + Vite, Tailwind **v4** (`@tailwindcss/vite`), tokens in `src/index.css` `@theme` | React 19 + Vite, Tailwind **v3** (`tailwind.config.js` + PostCSS) |
| Theme | Dark (`#0D0F17` background), blue accent tokens `accent-blue` / `accent-blue-strong` | Same dark palette in JS config; 35 uses of Tailwind default palette classes and 10 raw hex values in components |
| Component library | None (hand-built) | None; `lucide-react` icons, `recharts` charts, `react-hook-form` |
| Icons | Inline SVG | `lucide-react` |
| Fonts | `Inter` declared but **never loaded** (falls back to system-ui) | Inter from the Google Fonts CDN (violates self-host rule) |
| Data fetching | `@tanstack/react-query` + axios | same |
| `data-testid` | **none** | **none** |
| Unit tests | none (no Vitest/Jest) | none |
| Images | Vehicle photos are external URLs (`main_image_url`, `vehicle_images`, Unsplash/Wikimedia; trade-in photos on Cloudinary). Fallback: truck icon on grey. Local demo data has no photos, so baseline cards show the fallback. | Same URLs in lists/forms |

Hard-coded content worth noting: About page shows fixed stats ("22+", "8", "5"); Contact showed a placeholder address and demo hours (since 2026-12-01 the demo address is "Near Teen Talwar, Clifton, Karachi (demo)" with a real OpenStreetMap map; see `storefront/src/config/showroom.js`).

### 1.2 Storefront routes (32)

Public: `/`, `/cars`, `/cars/:id`, `/compare`, `/emi-calculator`, `/service`, `/trade-in`, `/about`, `/contact`, `/login`, `/signup`, `*` (404).
Account (`/account/…`, protected, `AccountLayout` side menu): index (Overview), `profile`, `bank`, `deals/:id?`, `reservations`, `purchases`, `checkout/:id`, `receipts/reservation/:id`, `receipts/service/:id`, `test-drives`, `enquiries`, `enquiries/:id`, `trade-ins`, `trade-ins/new`, `garage`, `service-bookings`, `service-bookings/new`, `wishlist`, `reviews`, `notifications`.
Modals: Checkout (reserve), Test drive, New enquiry, Confirm dialog, Review form.

Components (29): `cars/` CarCard, CarGrid, CompareBar, FilterBar, ImageGallery, SpecTable, StockBadge, TestDriveModal · `common/` BackButton, ConfirmDialog, EmptyState, ImageWithFallback, LoadingSpinner, ModalOverlay, ProtectedRoute, StarRating, StatusBadge · `enquiries/` CategoryBadge, NewEnquiryModal · `forms/` ImageUploader, PasswordField · `layout/` AccountLayout, Footer, Navbar · `payment/` BankCard, CheckoutModal, PinHint, ProcessingSteps, Receipt · `reviews/` ReviewForm.

### 1.3 Staff routes (37)

`/login`, `/change-password`, `/access-unavailable`, `/` (role home), `/today`, `/dashboard`, `/vehicles` (+ `new`, `:id`, `:id/edit`), `/customers` (+ `new`, `:id/edit`), `/test-drives` (+ `new`, `:id/edit`), `/deals`, `/deals/:id`, `/sales`, `/sales/new`, `/service` (+ `new`), `/commissions`, `/trade-ins`, `/restock-priority`, `/reviews`, `/service-bookings`, `/enquiries`, `/enquiries/:id`, `/email-log`, `/reservations`, `/staff` (+ `new`, `:id`, `:id/edit`, `technicians/:id`).

Components (14): charts (CommissionLineChart, SalesBarChart), common (BackButton, ConfirmDialog, DataTable, EmptyState, ErrorBoundary, ImageLightbox, LoadingSpinner, ModalOverlay, StatusBadge), layout (PageWrapper, Sidebar, Topbar). Feature panels live in pages: `SalesAssistance`, `AcquisitionPanel`.

---

## 2. Design tokens (final proposal)

One source file `tokens.css` (CSS variables). Storefront maps them in `@theme`; staff Tailwind v3 config maps them as `rgb(var(--x) / <alpha-value>)`. Components use token names only.

### 2.1 Colour

> **Superseded on 2026-11-28 by theme G (Italian tricolour)** — current values, contrast and rules are in DECISIONS.md ("colour theme G"). The table below is the original proposal.

| Token | Value | Use |
|---|---|---|
| `paper` | `#FBFAF7` | page background |
| `surface` | `#FFFFFF` | cards, modals, table rows |
| `ink` | `#111418` | main text, dark buttons |
| `ink-muted` | `#5B6470` | secondary text, **form underlines** |
| `line` | `#E6E2DA` | decorative hairlines and card borders only |
| `night` | `#0F1419` | dark sections, footer, hero overlay |
| `night-2` | `#161D25` | footer tiles |
| `night-muted` | `#A7B0BA` | secondary text on `night` (added) |
| `accent` | `#0B6E6E` | primary buttons, links, active states, menu square |
| `accent-hover` | `#095858` | hover/pressed |
| `stripe` | `#E3A72F` | slanted-button stripe, thin highlights (decorative) |
| `focus` | `#1F6FEB` | `:focus-visible` ring (2px + 2px offset) |
| `success` | `#1E7B3C` | status badges (Collected, Available, Sent) |
| `warning` | `#8A5A00` | status badges (Reserved, Expiring, Skipped) |
| `danger` | `#B42318` | errors, Cancelled/Failed |
| `info` | `#1F5FAD` | neutral info (Requested, Queued) |

Badges use the semantic colour as text on a 10% tint of itself on `surface`.

Measured contrast (WCAG):

| Pair | Ratio | Rule |
|---|---|---|
| ink on paper | 17.7 | pass |
| ink-muted on paper / surface | 5.8 / 6.0 | pass body text |
| accent text on paper / surface | 5.8 / 6.1 | pass |
| white on accent / accent-hover | 6.1 / 8.2 | pass |
| white on night | 18.5 | pass |
| night-muted on night / night-2 | 8.4 / 7.7 | pass |
| stripe on night | 8.7 | pass (also usable as text on dark) |
| focus ring on paper / night | 4.4 / 4.0 | pass non-text 3:1 |
| success / warning / danger / info on surface | 5.3 / 5.9 / 6.6 / 6.4 | pass |
| stripe on accent | 2.8 | decorative only, never text |
| line on paper | 1.2 | decorative only; never a form boundary (inputs use `ink-muted`, 5.8) |

### 2.2 Type

| Role | Font | Spec |
|---|---|---|
| Display / headings | **Playfair Display** (self-hosted via `@fontsource/playfair-display`, weights 400/500) | Hero `clamp(2.5rem, 6vw, 5.5rem)`, uppercase, line-height 1.05; section titles `clamp(1.75rem, 3.5vw, 3rem)` |
| Body / UI | **Inter** (`@fontsource-variable/inter`) | 16px body, 14px dense UI (staff tables) |
| Label | Inter 500 | 11–12px, uppercase, letter-spacing 0.12em |

Preload the Playfair 400 Latin woff2; `font-display: swap`. Staff portal uses Playfair only for page titles; everything else Inter.

### 2.3 Space, shape, motion

| Token | Value |
|---|---|
| `--container` | 1280px; gutters 16px (mobile) / 32px / 64px (≥1280) |
| Section rhythm | 64px mobile, 96px tablet, 128px desktop |
| Radius | `--radius-sm` 2px (buttons, inputs), `--radius` 4px (cards, modals) |
| Shadow | `--shadow-card` very soft; `--shadow-lift` for hover |
| `--ease-out` | `cubic-bezier(.22,.61,.36,1)` |
| `--dur-fast / base / slow` | 150ms / 300ms / 600ms (hero ken-burns 8s) |
| Touch target | ≥44px |

---

## 3. Component kit (Phase 1)

Built once per app from the shared tokens (storefront gets all; staff gets the functional subset marked S).

| Component | Notes | Staff |
|---|---|---|
| `Button` solid / outline / ghost | rectangular, uppercase small, loading + disabled | S |
| `SlantButton` | skewX(-12deg) accent parallelogram, text un-skewed, left `stripe`, hover stripe grows + chevron nudges 4px, `as="a"` support | — |
| `HeaderCta` | thin outline rect, uppercase tracked | — |
| `MenuSquare` | accent square, hamburger → X | — |
| `IconButton` | close, zoom, wishlist, compare, carousel arrows (accent squares) | S |
| `TextLink` | underline sweep | S |
| `Input`, `Select`, `Textarea`, `Checkbox` | storefront: underline style (`ink-muted` 1px, `accent` 2px on focus); staff: boxed compact; label + `aria-describedby` error | S |
| `Modal`, `Drawer` | focus trap, Esc, return focus, scroll lock (replace current `ModalOverlay` internals, keep its API) | S |
| `Card`, `Badge`, `Tag/Label`, `SectionTitle` | hairline cards, semantic badges | S |
| `Skeleton` | grid-shaped placeholders | S |
| `Reveal` | IntersectionObserver fade/slide 40px, once | — |
| `Carousel` | scroll-snap, keyboard arrows, prev/next squares | — |
| `Lightbox` | counter "n / N", arrows, Esc (staff already has `ImageLightbox`) | S |
| `ShowMore` | "Showing X out of Y cars" + progress line | — |
| `StageTracker` | deal stage steps for account Deals | S |
| `DataTable` (staff) | sticky header, 44px rows, hairlines, loading/empty/error | S |
| `Wordmark` | original SVG "AutoEdge" wordmark + "AE" monogram (no shield, no crest) | S |

Dev-only gallery route `/__ui` in each app, excluded from production builds.

---

## 4. Page mapping

### 4.1 Storefront public

| Our page | Reference section | Plan |
|---|---|---|
| Navbar (all pages) | Header + overlay menu | Thin bar, centred wordmark; desktop direct links Cars · Compare · Wishlist · Account (or Log in); outline CTA "Book test drive" → `/cars`; accent menu square opens overlay: 01 Cars, 02 Compare, 03 EMI calculator, 04 Trade-in, 05 Service, 06 About, 07 Contact, 08 Account/Log in; side column: contact details from Contact page, notifications/wishlist counts kept |
| `/` Home | Hero slider, tiles, newest carousel, story split, CTA | Hero slides from featured cars API (title, price, slanted "View car"); tiles **Cars for sale / Trade-in / Test drive / Service**; carousel "Newest cars" from existing featured/catalog API; "Why AutoEdge" split with our own short copy; CTA band (Create account / Compare). Service menu block kept lower on the page |
| `/cars` | Cars in stock banner + dropdown bar + grid + Show more | Keep every filter, sort, search and URL param; dropdown bar on desktop, drawer on mobile; `aria-live` result count; Show more with "Showing X out of Y cars" (uses existing pagination API) |
| Car card | Studio card with spec row and two buttons | Image on dark gradient, badges from stock status (Only N left / Reserved / Sold / Request this car), make label, model, spec row from fields we have (year, fuel, transmission, mileage), price; buttons **See details** (outline) + **Buy now** (solid, when in stock); wishlist/compare icon buttons kept |
| `/cars/:id` | Gallery + facts + seller dock + contact modal + related carousel | Gallery left with counter and lightbox; right panel title/price/actions **Buy now, Reserve, Book test drive, Send enquiry, Trade in towards this car, Wishlist, Compare** unchanged; spec table; reviews; EMI block; related cars carousel from catalog API (same body type). Mobile: action panel moves above About/Reviews (baseline shows it far down) |
| Seller dock | Sticky dock with person + Contact | "AutoEdge sales team" dock with Send enquiry button (opens existing enquiry modal). No personal photo: we have no salesperson-per-car data |
| `/compare`, `/emi-calculator` | none | Restyle with tokens only |
| `/service` | Service page (intro, advisor, form, workshop photo) | Intro, service menu, technicians grid from the existing public technicians API, CTA to book (existing booking flow) |
| `/trade-in` | Collage section | Collage of our own images (placeholder blocks if none), steps, CTA |
| `/about` | Story split + team | Our copy; **replace hard-coded stats** with live counts if available from public APIs, otherwise drop them (decision D4) |
| `/contact` | Contact Us page + hours panel | Underline form reusing the enquiry endpoint (logged-in) or login prompt; dark hours panel; **no map** (placeholder address) |
| `/login`, `/signup`, 404 | none | Split layout: dark photo/colour panel + underline form |
| Footer | Dark textured footer | Wordmark, address/hours/email from Contact page, link columns, demo-project notice, "Scroll to top" |

### 4.2 Customer account (style only)

Serif page titles, hairline cards, slanted button for the one main action per page, no hero motion.

| Page | Notes |
|---|---|
| Account layout | Side menu becomes a hairline list (desktop) / horizontal scroll tabs (mobile; baseline mobile shows the 13-item menu before content) |
| Deals list + detail | `StageTracker` (Shopping → Reserved → Awaiting pickup → Collected; Cancelled/Expired/Refunded shown as end states); money table; timeline. **Fix doubled back link** |
| Reservations | **Fix "Vehicle #N"**: card shows car title + image (data from existing vehicle endpoint per id, or included field — check, see risk R3) |
| Purchases, Receipt, Checkout | Money rows right-aligned, tabular numerals |
| Wallet (bank) | Demo card (kit DemoCard: click/Enter/Space flips to the CVV), freeze / unfreeze, Debit/Credit columns (card-system) |
| Test drives, Enquiries (+ thread), Trade-ins (+ new), Garage, Service bookings (+ new), Wishlist, Reviews, Notifications, Profile | Restyle; keep all actions |

### 4.3 Staff portal (functional variant)

Light theme with the same tokens; left sidebar (grouped as today), compact top bar, dense `DataTable`s, consistent form grid. No overlay menu, hero or heavy motion. Pages: Today, Dashboard (charts recoloured to tokens), Vehicles (+ form/detail), Customers, Test drives, Deals, Sales and pickups (+ Record Sale with Sales Assistance), Commissions, Trade-ins (+ AcquisitionPanel), Restock priority, Reviews, Service bookings, Workshop jobs, Enquiries (+ thread), Email log, Reservations, Staff (+ technician profile), Login/Change password.

---

## 5. Skipped (no equivalent in AutoEdge)

News, events/calendar, Instagram feed, video channel, leasing/flex-leasing, racing, storage/preparation packages, jobs/recruiting, partner-country switch, PDF flyers, credit assessment, brand logo tiles (we are not a brand dealer), embedded map (address is a placeholder), per-car salesperson photo/name (no such data). Nothing from the reference is copied: no logo, shield, brand names, copy, photos or icons.

---

## 6. Motion rules

- Only `transform` and `opacity`; durations from tokens; ease `--ease-out`.
- `prefers-reduced-motion: reduce` → no ken-burns, parallax, auto-advance or stagger; fades become instant.
- Hero auto-advance 7s, pauses on hover/focus, visible pause button, dots are buttons with labels.
- Scroll reveal once per element (IntersectionObserver), 40px, 60ms stagger, never on account or staff pages.
- Route change: ≤250ms fade + slim top progress bar.
- Overlay menu: 300ms fade/slide, link stagger 40ms, focus trap, Esc, body scroll lock.
- Prefer CSS + a tiny `Reveal` hook; add Framer Motion only if the hero/menu need it (decision D2).

---

## 7. Known bugs and how they will be fixed

| Bug | Evidence (baseline) | Fix plan |
|---|---|---|
| Timestamps off by 5 h in UTC+5 | `staff-email-log-1280.png`: 12:19 PM where the true local time was 5:19 PM; `store-acct-deal-detail-1280.png` shows 5:19 PM and 10:19 PM for events one second apart | API returns three forms: naive UTC (`2026-11-26T12:19:59`, Email Log and most rows), UTC with offset (`…+00:00`, deal events), and DB-default columns such as `sales.sale_date` that take the **database session time zone** (local test server = Asia/Karachi, so 17:19 naive). One `parseApiDate()` util per app: if no offset, append `Z`; used by every formatter and countdown (36 direct `new Date(` calls in 21 component files today). Vitest test run with `TZ=Asia/Karachi` that fails before and passes after. Production Neon session time zone should be UTC (to confirm, R1) |
| Doubled back link on deal detail | `store-acct-deal-detail-1280.png`: "Back to deals" + "All deals" | Keep one BackButton |
| Reservation card "Vehicle #N" | `store-acct-reservations-1280.png`: "Vehicle #7", "Reserved: —" | Show title + image; also fix empty "Reserved" date |
| Contrast / focus rings | Previously fixed on dark theme | Re-verify with the new tokens via the automated contrast audit |

---

## 8. Risks

| # | Risk | Mitigation |
|---|---|---|
| R1 | DB-default timestamps follow the database session time zone; if Neon is not UTC, "append Z" is wrong for those columns | Owner checks `SHOW timezone` on Neon (read-only) before Phase 9; local test server should run with `timezone = 'UTC'` so local screenshots match production |
| R2 | No `data-testid`s exist, so there is no selector contract to protect; regressions can only be caught by flows | Re-run the three DEMO.md stories in the browser after Phases 5, 6, 8 and 9 |
| R3 | "Vehicle #N" fix may need vehicle title/image in the reservation response; ground rule forbids API changes | First try existing data (public vehicle detail by id, cached); if that is not acceptable, stop and ask |
| R4 | Two Tailwind majors (v4 storefront, v3 staff) | Shared `tokens.css` of plain CSS variables; each app maps it in its own config (decision D1) |
| R5 | Switching from dark to light theme touches every page; partial phases will look mixed | Phase 1 adds tokens alongside the old ones; old tokens are removed only after Phase 9 |
| R6 | New dependencies (fonts, possibly Framer Motion, Vitest) add bundle weight | Code-split; fonts subset to Latin; Lighthouse check in Phase 10 |
| R7 | Local demo data has no vehicle photos, so screenshots under-represent the image-led design | Use a few public-domain/own test images only in the local demo DB, never committed (decision D5) |
| R8 | Playwright is not installed; Phase 0 used headless Chrome via the DevTools protocol (same result) | Keep that approach unless you want Playwright added as a dev dependency |
| R9 | Hard-coded About stats conflict with "no fake numbers" | Decision D4 |

---

## 9. Decisions needed before Phase 1

| # | Question | Options (recommended first) |
|---|---|---|
| D1 | Token sharing | **(a)** `packages/ui-tokens/tokens.css` imported by both apps through a Vite alias; (b) duplicate the file in each app |
| D2 | Animation library | **(a)** CSS + small hooks, no Framer Motion; (b) Framer Motion for hero and overlay menu only (route-split) |
| D3 | New frontend dev dependencies: `@fontsource/playfair-display`, `@fontsource-variable/inter`, `vitest` (+ `jsdom`) in both apps | **(a)** approve; (b) fonts only, put the timezone test in a plain Node script |
| D4 | About page stats ("22+", "8", "5") | **(a)** replace with live counts from existing public APIs (vehicles, service types, technicians); (b) remove them |
| D5 | Local screenshot photos | **(a)** add a few local-only test images to the demo DB (not committed); (b) keep placeholders |
| D6 | Heading font | **(a)** Playfair Display; (b) Cormorant Garamond |

---

## 10. Baseline screenshots

`ui-shots/baseline/<name>-<width>.png`, widths 390/768/1280/1920, full page (capped at 12,000 px):

- Storefront public: `store-home`, `store-cars`, `store-car-detail`, `store-compare`, `store-emi`, `store-service`, `store-trade-in`, `store-about`, `store-contact`, `store-login`, `store-signup`, `store-not-found`
- Storefront account: `store-acct-overview`, `-reservations`, `-bank`, `-enquiries`, `-wishlist`, `-checkout`, `-tradein-new` (demo1); `-deals`, `-deal-detail`, `-purchases`, `-garage`, `-notifications` (demo2)
- Staff: `staff-login`, `staff-today`, `-dashboard`, `-vehicles`, `-deals`, `-deal-detail`, `-sales`, `-sale-new`, `-test-drives`, `-trade-ins`, `-reservations`, `-enquiries`, `-commissions`, `-email-log`, `-staff`, `-customers`

---

## 11. Phase 1 as built

| Item | Where |
|---|---|
| Token source | `packages/ui-tokens/tokens.json` (colours, fonts, radius, shadow, motion, layout) |
| Shared base CSS | `packages/ui-tokens/base.css`: focus ring (`--ae-focus`, 2px + 2px offset), reduced-motion override, `.ae-display/.ae-hero-title/.ae-section-title/.ae-page-title/.ae-label/.ae-tabular`, `.ae-container`, `.ae-section`, `.ae-slant`, `.ae-link`, `.ae-skeleton`, `.ae-reveal`, overlay entrances, `.ae-burger`, carousel track, `.ae-lift` |
| Sync | `node packages/sync.mjs` (write) / `--check` (CI drift check). Outputs: `src/styles/ae-tokens.css`, `src/styles/ae-base.css`, `src/ui/kit/**`, `src/utils/apiDate.js` (+ test), `src/dev/UiGallery.jsx`, `scripts/test-timezones.mjs` in both apps; `storefront/src/styles/ae-theme.css` (Tailwind v4 `@theme`); `frontend/tailwind.ae-tokens.js` (Tailwind v3 theme) |
| Kit (`src/ui/kit`) | Button (solid/outline/ghost/line/onDark/dark), SlantButton, IconButton, TextLink, Spinner, Input/Select/Textarea/Checkbox (underline + boxed), Dialog, Modal, Drawer, Card, Badge, Tag, SectionTitle, Skeleton/SkeletonCard, Reveal, ShowMore, Carousel, Lightbox, MenuSquare, StageTracker, Pagination, Wordmark/Monogram, icons, hooks (`usePrefersReducedMotion`, `useScrollLock`) |
| Date util | `src/utils/apiDate.js`: `parseApiDate(value, { sourceZone })`, `formatApiDateTime/Date/Time`, `msUntil` |
| Tests | `npm.cmd test` runs Vitest under TZ=Asia/Karachi and TZ=UTC (19 tests each) |
| Gallery | `/__ui` in both apps, only when `import.meta.env.DEV`; production `dist/` contains no gallery code |
| Fonts | Self-hosted via @fontsource; Google Fonts removed from the staff portal |

Existing pages keep the current dark look until their phase; only fonts (now actually loaded), the focus-ring colour and reduced-motion handling changed globally.

Known follow-ups: the faint section number in `SectionTitle` was fixed in Phase 3 (own column, never overlaps).

## 12. Phase 2 as built (storefront shell)

| Part | File |
|---|---|
| Top bar | `components/layout/TopBar.jsx` |
| Header (direct links, counters, wordmark, CTA, menu square) | `components/layout/Navbar.jsx` |
| Full-screen menu | `components/layout/SiteMenu.jsx` (kit `Dialog`) |
| Footer | `components/layout/Footer.jsx` (`.ae-tiles` texture) |
| Progress bar, page fade, scroll-to-top button | `components/layout/RouteEffects.jsx` |
| Shell, skip link | `App.jsx` |
| Showroom details | `config/showroom.js` |
| Wishlist count | `hooks/useWishlistCount.js` |
| Font preload | `scripts/vite-preload-fonts.mjs` (both apps) |

Interim: pages are still the old dark design inside the new light shell; this is expected until their phase.

## 13. Phase 3 as built (theme G, tricolour button, Home)

### 13.1 Tokens (theme G, source `packages/ui-tokens/tokens.json`)

paper/surface #FFFFFF, ink #1A1A1A, line #E6E6E6, accent #B0101E, accent-hover #8A0C18, accent-on-dark #F0626B, stripe #008C45, night #0B0B0D, night-2 #18181E, focus #1F6FEB, danger #C62828, logo-silver #868D95, logo-ink #111418. Storefront legacy aliases in `index.css` were remapped so no blue remains outside the focus ring: `accent-blue` #F5828A (hover #F9AAB0), `accent-blue-strong` = accent, `status-scheduled` #D1D5DB, bank card #8A0C18 to #3A050B; all `focus:` rings use the focus token. Measured ratios are in DECISIONS.md (Phase 3) and in the gallery's "Measured contrast" grid.

### 13.2 Slanted button (`SlantButton`, styles in base.css)

**Default primary = split** (the owner's own choice; it overrides the Phase 3 brief). `variant="primary"` (or the alias `"split"`, class `.ae-split`): a red parallelogram leaning like "\" (skewX 30deg) with a separate 8px green bar 10px to its left. At rest the green bar sits 12px lower; on hover or keyboard focus it rises, the red drops 2px and darkens to accent-hover, so they line up. The text is never skewed. No arrow unless `arrow` is passed (then it moves 4px on hover). Focus: 2px focus-colour outline 3px outside. Disabled and loading keep the shapes, desaturated, with no movement. Reduced motion removes the transition. Icon-only (`icon` + `label`): a 44px red body plus the green bar (used by the floating scroll-to-top, with a shape-following drop shadow).

**Optional `variant="tricolour"`** (Phase 3 brief, class `.ae-slant`): container `skewX(-12deg)` with an upright label; edge green 4px, white 2px, then the red body; hover widens green to 7px, darkens the red and moves the arrow 4px (240ms); active scale .97; arrow unless `arrow={false}`.

**Other variants** use the skewed `.ae-slant` shape: `outline` (ink line; flag edge and a light fill only on hover), `ghost`, `onDark` (white line), `white` (white body, red text, for the red band), and icon-only (square 44px). `state="hover|focus"` is for the gallery only.

### 13.3 Car card (`CarCard`, packages/ui-kit)

4:3 photo on a night gradient (shield at 30% when there is no photo); status badge; optional compare toggle; make label, serif model + year, price, spec list; slanted "View" (split primary) or a custom `footer`. Out of stock: grayscale photo, night overlay and a "Request this car" footer. `SkeletonCard` matches its box. Used on Home now, on the Cars list in Phase 4.

### 13.4 Home structure (`pages/public/HomePage.jsx`)

One sr-only h1 "AutoEdge Car Showroom", then:

1. **Hero slider** (`components/home/HeroSlider.jsx`): newest in-stock cars with a photo, max 5. Cross-fade plus slow zoom, 7s per slide; scrim of at least 74% night behind the text; eyebrow, serif make/model, strap (price · year · fuel), "View car", outline "Browse cars", "EMI calculator" link. Pause/Play first in tab order; dots (44px); prev/next on desktop in the bottom control row; swipe and arrow keys. Autoplay stops when the tab is hidden, on hover or focus, after Pause, and always with reduced motion. First image eager with fetchpriority high; fixed height so there is no layout shift. No usable photo: night hatch, shield watermark, "Find your next car". `HeroSkeleton` while loading.
2. **Photo tiles** by body type (top 4 from loaded data) linking to `/cars?body_type=`; counts only when the loaded list is complete.
3. **Newest cars** carousel of `CarCard` (first 10), skeletons, empty and error states; out of stock keeps "Request this car".
4. **Why AutoEdge**: four factual points and a CSS checker collage with the shield.
5. **Services**: real service types; "From" price only when the API has a base price.
6. **Visit us** night band from `config/showroom.js` ("(demo)" labels), Contact button, hatch map placeholder (no embed).
7. **Red CTA band**: white "Browse cars" and outline "My account" / "Create account".

Header CTA is "Browse cars" (split primary; green drop 8px in the header so the red is centred). The floating scroll-to-top hides while the footer "Scroll to the top" button is in view (IntersectionObserver). "CAR SHOWROOM" in the small logo lockup is hidden below 480px.

## 14. Phase 4 as built (Cars list, `/cars`)

Audit before the restyle (all kept, no new filters, same URL parameter names): search `q` (400ms debounce); make, body_type, fuel_type, condition_type (options from `GET /public/vehicles/filters`); year_min/year_max, price_min/price_max (numbers); in_stock_only; sort newest | price_asc | price_desc | rating; page (12 per page, numbered with Previous/Next, window of 7). There is no transmission filter in the API, so none was added. Every change resets to page 1; "Clear filters" resets everything including sort (as before).

### 14.1 Page (`pages/public/InventoryPage.jsx`)

White page-title band: breadcrumb (Home › Cars), eyebrow, one h1 "Cars in stock" (`SectionTitle level={1} size="page"`, no number), live count line (`aria-live`): "N cars in the showroom" / "N cars match your filters", plus "· page x of y"; "The car list is unavailable right now." on error. Results region: skeleton grid while loading (same box as the card), empty state (shield, message, split "Clear filters" when filters are active), error state (alert icon, message, outline "Try again" with a refresh icon), action errors (icon + text). Pagination: outline slanted icon buttons for Previous/Next and 44px page numbers (current page white on accent, `aria-current="page"`). Changing page scrolls so the filter bar sits under the header and moves focus to the results region.

### 14.2 Filter bar (`components/cars/FilterBar.jsx`; defaults and chip labels in `components/cars/filters.js`)

- Desktop (lg+): sticky under the header (`top-16`), translucent white. Row: Search, Make, Body type, Fuel, Sort by (kit underline fields with labels), "More filters" toggle with a count of active hidden filters. Expanded row: Condition, Year from/to, Price from/to ($), In stock only. Changes apply at once.
- Below lg: outline "Filters" button with the active count, current sort shown beside it. Opens the kit `Drawer` (full height, full width at 390): every control incl. sort; edits are a draft until the split "Apply"; "Clear all" resets the draft; Esc/Close/backdrop discard. Focus is trapped (kit Dialog) and returns to the Filters button.
- Chips under the bar on all widths: one removable chip per active filter ("Make: Toyota", "Year from 2018", "Up to $50,000", "In stock only"…), 44px targets, plus "Clear filters".

### 14.3 Grid and card (`components/cars/CarGrid.jsx`, kit `CarCard`)

1 column below 640px, 2 from 640, 3 from 1024, 4 from 1536. Kit `CarCard` gained: `onWishlist`/`wishlisted` (heart on the photo; logged-out users go to login and come back to the same scroll position, as before), `meta` (rating: one star in the warning colour + value + review count, or "No reviews yet"), `actions` (the "Buy now" link to checkout, kept from the old card), `sizes` and an automatic Cloudinary srcset, `revealIndex` (stagger). Specs: fuel, transmission, body type. Stock chip: In stock / Only N left / Out of stock. Out of stock: shaded photo, "Request this car" (or "Log in to request" when logged out) and after a request "Requested · N people waiting". The first 4 photos load eagerly, the rest lazily. The old `components/cars/CarCard.jsx` was removed (StockBadge stays for the detail, compare and wishlist pages).

Reveal: `.ae-card-in` (base.css) fades and rises each card with a 60ms stagger (capped at 12) when a result set mounts, i.e. on first load and after every filter, sort or page change. Toggling wishlist or compare does not replay it. Fill-mode `backwards` keeps the hover lift working. None under reduced motion.

### 14.4 Image sizing helper (`packages/ui-kit/src/image.js`)

`cloudImage(url, width)` inserts `f_auto,q_auto,w_<width>` after `/upload/` only for `res.cloudinary.com` (or `*.cloudinary.com`) `/image/upload/` URLs; other URLs, empty values, bad widths and already-transformed URLs (first segment after `/upload/` is a transformation such as `w_300` or `c_fill,w_300`) are returned unchanged. `cloudSrcSet(url, widths)` returns a srcset or undefined. Vitest: `image.test.js` (6 tests). Used in CarCard (400–1200w), the Home hero (960–2560w, `sizes="100vw"`) and the Home tiles (400–1200w).

### 14.5 Phase 4 fixes (owner pre-step before Phase 5)

- New kit `CarImage`: a fixed box that always paints the night gradient with a faint shield; the photo covers it when it loads, and `onError` drops the photo so the same placeholder stays. Used by CarCard, the Home hero slides and the Home body-type tiles (and the Phase 5 gallery). Verified with photo requests held back (no white boxes) and with a local demo car pointed at a missing file.
- The sticky filter bar is fully opaque (`bg-paper`, 1px bottom border); no translucency or blur.
- Lazy loading checked with a real step-by-step scroll at 390, 768 and 1280: every card photo loads as it comes into view.

### 14.6 Shell fix

`RouteTransition` (RouteEffects.jsx) now reacts only to a real path or hash change. Before, the navigation type switching from POP to REPLACE on the first query-string update scrolled the page to the top and replayed the fade on the first filter or page change after a fresh load.

## 15. Phase 5 as built (Car detail, `/cars/:id`)

Audit before the restyle (all kept, same API calls): gallery (main image first, then `images`, photo credits, "Images are for illustration only."), title, stock badge, "N people waiting" (out of stock), price; Buy now (link to `/account/checkout/:id`, in stock); Reserve this car (CheckoutModal, login first); Book a test drive (TestDriveModal, login first); Send enquiry (NewEnquiryModal, "Enquiry about …", login first); out of stock: Request this car / Log in to request / Requesting… / Requested (409 = already requested; refreshes the waiting count) and Send enquiry; trade-in link ("Trade in your car towards this one", via login when logged out); wishlist toggle (login first, error message); compare toggle; spec table; description; EMI mini-calculator (down payment %, rate, term; EMI, down payment, loan, interest, total) with "Open full EMI calculator" and "Ask about finance" (Finance enquiry); reviews (average, count, list with name, Verified, rating, date via `formatDate`, title, body; Load more; ReviewForm for logged-in users, "Log in to write a review" otherwise); compare bar; not-found / error message. The public API has no reserved or sold state and no features list.

### 15.1 Layout (`pages/public/CarDetailPage.jsx`, `components/cars/detail/*`)

- Breadcrumb Home › Cars › Make Model, plus "Back to results" (to `/cars?<the list's query>`; the list restores its scroll) or "All cars" when the visitor did not come from the list.
- Desktop grid: gallery and the detail sections (on-page nav, Overview, Specifications) on the left; the key-facts panel on the right spans both rows and is sticky (`top-24`). Below the grid, full width: Finance (EMI), Reviews, Similar cars. Phones: gallery, panel, details, then the rest.
- Panel (`ActionPanel`): year · condition · body line, the single h1 (serif uppercase make and model), kit Badge (In stock / Only N left / Out of stock in the dark tone) with "N people waiting", big price, key-spec grid (year, mileage, fuel, transmission, body, colour; only present values), rating line (links to #reviews), then the actions: one split primary (Reserve this car, or Request this car / Log in to request / Requested when out of stock), outline Buy now, Book a test drive, Send enquiry, outline Add to wishlist / Compare (aria-pressed), the trade-in link.
- `MobileActionBar` (below lg): price + the same primary action, fixed at the bottom, above the compare bar when it is open; pads the page bottom by its height; lifts the floating scroll-to-top (`--ae-float-offset`); slides away while the checkout, test-drive or enquiry modal or the lightbox is open.
- Sections use `Reveal` and `SectionTitle` (h2). Spec table: two columns from md. EMI: kit fields, big EMI value (accent), result rows, split "Ask about finance", link to the full calculator. Reviews: average with stars, count, ReviewForm or log-in link, list, outline "Load more reviews". Similar cars: shared CarCard, up to 4, from `GET /public/vehicles` with the same body type (or the same make), excluding this car.
- States: `DetailSkeleton` (same boxes), `DetailProblem` not found (shield, "Car not found", Browse all cars) and error (alert icon, "Something went wrong", outline Try again with refresh icon).

### 15.2 Gallery (`DetailGallery`) and lightbox

4:3 main photo; all photos are stacked `ae-gallery-slide`s that cross-fade (450ms); zoom on hover only with a fine pointer at 1024px+. Each photo is a kit `CarImage` (night gradient + shield underneath, fallback on error). Cloudinary sizes: main 640–1600w, thumbnails 160/320w, lightbox 1200–2400w (`cloudImage`/`cloudSrcSet`). First photo eager with fetchpriority high, the rest lazy. Arrows, counter, swipe. Clicking the main photo opens the kit Lightbox (now with swipe and `onClose(index)`): arrows and Left/Right keys, Esc, focus trap, counter; on close focus goes to the thumbnail of the photo being viewed. Out of stock: greyscale photos and an "Out of stock" overlay. No photos: the placeholder and "No photos of this car yet." Credits and the illustration note are kept.

### 15.3 Phase 5 fixes

Display prices use `formatDisplayPrice` (whole dollars when .00); money flows keep two decimals. "Colour" in all labels. Thumbnail strip scrollbar hidden (`.ae-no-scrollbar`).

### 15.4 Removed

`components/cars/ImageGallery.jsx` and `components/cars/SpecTable.jsx` (used only by this page). `StockBadge` stays for the compare and wishlist pages.

## 16. Phase 6 as built (forms, modals, auth)

### 16.1 Audit (all kept: fields, rules, message meanings, API calls)

| Item | Fields | Validation / messages | API |
|---|---|---|---|
| Reserve (CheckoutModal) | hold period 7/14/21/30 days, account password | "Please enter your account password to confirm."; 401 "Incorrect password…"; 402 detail or "Payment declined — insufficient funds." (+ Top up); 409 detail or "This car was just reserved or sold out." (+ Request this car); 422 details; "Something went wrong…"; inline "Insufficient funds — you need X but have Y"; "Could not load hold terms." (Retry); "Unable to load bank account…"; demo-money note | GET hold quote, GET bank summary, POST reservation (idempotency key, quote token) |
| Test drive (TestDriveModal) | date (next 14 bookable days, Mon–Sat), slot (available/taken), notes | submit disabled until date + slot; server detail or "Failed to request test drive."; success view "Test Drive Requested!" | GET slots, POST test drive |
| Enquiry and finance enquiry (NewEnquiryModal) | category, subject (max 150, counter), message | "Choose what your enquiry is about.", "Subject must be at least 3 characters.", "Message must be at least 5 characters."; server detail or "Failed to create enquiry…" | POST enquiry |
| Request this car | (button) | Requesting… / Requested; login first | POST restock request |
| Review (ReviewForm) | rating 1–5, title (optional, max 120), review (min 10) | "Please select a rating (1-5 stars).", "Review must be at least 10 characters.", 409 "You have already reviewed this vehicle.", server details; success "Review submitted/updated successfully!", "Review deleted.", "Failed to delete review." | GET my reviews, POST/PUT/DELETE review |
| ConfirmDialog (8 account pages) | — | title, message, confirm/cancel labels, variant, loading lock | (caller's) |
| Compare bar | — | "N car(s) selected", "Select N more…", Compare now (2+), Clear | — |
| Login | email, password | "Please enter your email and password", "Invalid email or password"; ?next= redirect | POST login |
| Sign up | full name, phone, email (live check), password, confirm | name/phone/email/password/match messages; "This email is already registered" / "Email is available"; submit errors | GET email check, POST register |
| Toast | service bookings cancel result | message, refunded/not | — |

No forgot/reset password pages exist. Account-page modals (bank top-up, garage) keep their own panels until their phase; they now run on the kit Dialog through `ModalOverlay`.

### 16.2 Kit Dialog and Modal

`Dialog` (base): native modal dialog, `aria-modal`, labelled title, focus trap, focus return, scroll lock. Esc is handled by a window-level listener and closes only the topmost dialog (`dialogStack`, Vitest), every time, wherever focus is; `escClose={false}` only while a payment is in flight. `backdropClose` and extra props pass through.
`Modal`: light surface; serif uppercase title (h2, never h1) with optional eyebrow and description; 44px close; scrolling body; footer for actions; `onSubmit` makes body + footer one form; `dismissible={false}` ignores backdrop clicks (dirty or submitting forms). Full-height sheet below 640px, centred panel with max width from 640px. Enter: fade + 16px rise (240ms); exit plays before unmount (180ms). None with reduced motion.

### 16.3 Field components

`Input` (+ `trailing` slot), `PasswordInput` (44px show/hide toggle, aria-pressed), `Textarea` (+ `showCount` counter), `Select`, `Checkbox`, `RadioGroup` (native radios, one tab stop, selected = dot + 2px ink border), `StarRatingInput` (five labelled radios, arrow keys, value written out "4 out of 5 stars"), `ErrorText`. All: visible label (optional/required marks), hint, error with alert icon + text in danger red announced with role="alert", aria-describedby, aria-invalid, 44px targets, focus ring (2px focus colour) plus the accent underline. No file upload in Phase 6 forms (the only upload is the account trade-in page).

### 16.4 Alert and Toast

`Alert`: info (i), success (check), warning (triangle), error (alert, role="alert"); others role="status"; optional title, actions, dismiss. `Toast`: an Alert on a white card fixed at the bottom (centred on phones, bottom-right from 640px), optional auto-hide paused on hover/focus, always dismissible.

### 16.5 Restyled

Reserve modal, test drive (date and slot choices as pressed buttons, taken slots struck through + "(taken)"), enquiry / finance enquiry (errors on their fields, focus moves there), review form + "Your review" card + delete confirmation, ConfirmDialog, compare bar (light, split "Compare now"), login and sign up (`AuthLayout`: form left, night panel with the logo right on desktop; single column below lg; password rules checklist), service-bookings cancel toast. Forms use the split primary for submit and outline for cancel; `SlantButton` gained `loadingLabel` so loading keeps the shape and the old wording ("Processing…", "Sending…").

### 16.6 Dates and times shown on the storefront (apiDate.js still not wired)

Car detail review dates (`formatDate`); reserve modal "Hold expires …" (`toLocaleString`, full date and long time); test-drive modal day buttons and success date (`toLocaleDateString`, local dates); account pages: bank transactions, deals, enquiries list and thread, new service booking, notifications, purchases, reservations (incl. countdown), my reviews, service bookings, test drives, trade-ins (incl. countdown); receipts. All unchanged.

## 17. Phase 7 as built (other public pages)

### 17.1 Audit (all data, behaviour and API calls kept)

| Route | Data and actions | API |
|---|---|---|
| /compare | ids from `?ids=` or the compare store; per car: photo, name, rating, stock, Buy now / View restock options, Remove; spec rows (price … stock) + description; Clear selection; empty state below 2 cars | `GET /public/vehicles/compare?ids=` |
| /emi-calculator | car picker (all cars, search when more than 5, "Enter a custom price"), `?vehicle=` / `?price=`, down payment 0–80 %, rate 0–25 %, term 12–84 months; EMI, breakdown, composition bar; Ask about finance (logged out: login; logged in: no action, existing TODO); disclaimer | `GET /public/vehicles` (paged) |
| /service | service types (name, base price, minutes, booking fee, specialty), technicians, CTA | `GET /public/service-types`, `GET /public/technicians` |
| /trade-in | four steps, what you need, how the estimate works, Create account CTA, log-in hint, demo notice | — |
| /about | story, figures, five points, demo notice | (now) `GET /public/vehicles`, service types, technicians for live counts |
| /contact | phone, address, hours (config/showroom.js), enquiry hint, demo notice, quick links | (now) the existing enquiry modal (`POST /store/enquiries`) |
| * (404) | message, Back, Go home, Browse cars | — |

No terms or privacy pages exist. None of these pages shows a date or time.

### 17.2 Shared page-title band

`components/layout/PageHeader.jsx` (extracted from the Phase 4 Cars page, which now uses it): breadcrumb Home › … › current, eyebrow, the single serif uppercase h1 (`SectionTitle level={1}`), one-line subtitle (optional aria-live), optional actions. Used by Cars, Compare, EMI, Service, Trade-in, About, Contact and 404.

### 17.3 Pages

- **Compare:** one column per car (CarImage 4:3, make label, serif model + year, display price, rating, kit Badge, Buy now / View restock options, Remove with the car name in its label); spec rows in the detail-page table style; rows whose values differ get a red "Differs" tag and a light tint (text, not colour alone); labels stay sticky on the left while the cars scroll sideways, with a "Scroll sideways to see every car" hint when the table is wider than the screen; skeleton while loading; error alert with Retry; empty state "Pick 2 or 3 cars to compare" (or "Pick one more car" with one selected) with a split "Browse cars".
- **EMI:** Loan details card (kit Select/Input, accent range sliders with values, term as a RadioGroup), a night summary card with the monthly EMI, breakdown list, composition bar with a text legend (amounts), split "Ask about finance", warning notice. Same maths (`utils/emi.js`).
- **Service:** numbered sections with service cards (real prices only), technician cards, a night CTA band.
- **Trade-in:** four numbered steps with large serif numbers, checklist, night "How we estimate value" card, split "Create account to start" (/signup, as before).
- **About:** story, live counts, the five points, night showroom block ("(demo)" kept) with Contact us, demo notice, credit "Design inspiration: formulaauto.dk".
- **Contact:** showroom details and hours, a map placeholder (no embed), "Send us a message" opening the existing enquiry modal (log in first when logged out), demo notice, quick links.
- **404:** the page-title band with the same three actions.

## 18. Phase 8 as built (account area, `/account/*`)

(The Phase 8 brief called this "section 15"; that number already holds Phase 5, so the account area is section 18.)

### 18.1 Audit: pages, dialogs, forms, kit components

| Route | Content and actions (all kept, same API calls) | Kit components now |
|---|---|---|
| /account (Overview) | greeting, unread count, shortcuts | stat cards, recent activity (latest 5 notifications, `GET /store/notifications`, TanStack Query), quick actions, SlantButton, Skeleton, Alert+Retry |
| /account/profile | edit name, phone, address; change password | Input, Textarea, PasswordInput (show/hide), Alert, SlantButton; wrong current password inline on the field |
| /account/bank (Demo wallet) | demo card (flip for the CVV), freeze / unfreeze, statement with filter and paging; Top up dialog | Modal (top-up: Input with field error, quick amounts, Alert), Alert, SlantButton |
| /account/deals, /deals/:id | deal list (paging ±50), deal detail: figures, next step, hold expiry, credits, links, link-an-enquiry form, history | Badge, Alert (next step), Select, SlantButton links, timeline list; one Back link |
| /account/reservations | list with filter, countdown, receipt, deal link, complete purchase, cancel (confirm) | VehicleThumb/VehicleName (CarImage + name), StatusBadge, ConfirmDialog, Alert+Retry, EmptyState |
| /account/purchases, /checkout/:id | purchase stages, pickup, receipt; checkout | legacy markup on the light palette |
| /account/test-drives | list, cancel (confirm) | VehicleThumb/VehicleName, StatusBadge, ConfirmDialog, Alert+Retry |
| /account/enquiries, /enquiries/:id | list with status filter, New enquiry dialog; thread, reply, close | NewEnquiryModal (kit), StatusBadge, Alert+Retry (load errors were silent before) |
| /account/trade-ins, /trade-ins/new | list, offers (accept/decline), acquisition; new trade-in form with photos | Input, Select, Textarea, ImageUploader (drop zone, thumbnails with Remove, "N of 8 photos", Alert per error), Alert, SlantButton |
| /account/garage | cars, add/edit dialog, delete confirmation, book service / history links | Modal + Input (year error on the field), ConfirmDialog, Alert+Retry |
| /account/service-bookings, /new | list, cancel, receipt; 5-step booking (car, service, technician, date and time, payment with password) | stepper (5 labelled segments + "Step n of 5 · name"), car cards with CarImage, PasswordInput (wrong password on the field), Alert, SlantButton, EmptyState |
| /account/wishlist | saved cars, remove | Alert+Retry, EmptyState |
| /account/reviews | own reviews, edit, delete | VehicleName, ConfirmDialog, Alert+Retry |
| /account/notifications | list, mark read on click, mark all read, load more | NotificationIcon (kit icons), "Unread" text label + dot, Alert+Retry |
| /account/receipts/* | reservation / service receipt | light palette |

**Dates shown (all through `utils/accountDates.js`, which parses with `apiDate.parseApiDate` — naive API values are UTC — and shows the viewer's local time; the Reserve modal hold expiry uses it too):** bank statement (date-time), deal hold expiry and history, enquiry list (relative) and thread (date-time), service booking day picker and summary, notifications (relative), purchases (pickup deadline), reservations (created, expires, countdown), reviews, service bookings (date, cancel prompt), test drives (date, booked, expiry), trade-ins (offer valid until, submitted, inspection), receipts (`components/payment/Receipt.jsx`), Overview recent activity.

**Car names:** reservations, test drives (API `vehicle` object, else loaded by id), reviews (`vehicle_label`, else loaded), deals (`vehicle` string from the API), service booking cars (garage), trade-in target ("Trading in towards …"). "Vehicle #N" now appears only if `GET /public/vehicles/:id` fails.

### 18.2 Direction

- Light account area: the legacy colour names used by the account markup (`bg-bg-*`, `text-text-*`, `accent-blue*`, `status-*`) now resolve to the light theme G palette (`storefront/src/index.css`), so every account page, receipt and old panel is paper/ink/line/red without rewriting each class. Account page h1s use the serif uppercase title style (`.ae-account h1`).
- Layout (`components/layout/AccountLayout.jsx`): from 1024px a paper sidebar (user card + the 14 links; active link: red left bar, ink semibold text, red icon). Below 1024px: a sticky horizontal tab strip under the header with the same 14 links (scrolls on its own; the active tab is scrolled into view and underlined in red). No sideways page scroll.
- Shared pieces restyled once: `StatusBadge` (kit Badge, icon + text for every status), `EmptyState` (dashed card, serif title, split action; new optional `actionTo`), `LoadingSpinner` (skeleton rows, announced), `BackButton` (kit label link, 44px).
- New: `components/account/VehicleSummary.jsx` (car name/photo by id via `GET /public/vehicles/:id`, cached with TanStack Query key `['vehicle-summary', id]`, skeleton while loading, "Vehicle #N" fallback), `components/account/NotificationIcon.jsx`, `utils/accountDates.js` (+ Vitest).

### 18.3 Phase 8b (pages Phase 8 left on the light palette only)

- **My purchases** (`pages/account/PurchasesPage.jsx`): one kit card per purchase; the card is also the purchase detail (`/account/purchases#sale-N` scrolls to it and outlines it in ink). Stage badge (icon + text), money table (two decimals), pickup / cancellation notices as Alerts, cancellation terms in a disclosure with an outline button, actions: one primary (Purchase messages / Message the showroom), links to deal history and the deposit receipt. Empty state, skeleton, error Alert with Retry.
- **Purchase checkout** (`PurchaseCheckout.jsx`): totals table with a "Pay now" total row, night "Pay from" block (demo wallet balance), insufficient-funds Alert with the top-up link, trade-in Select, kit PasswordInput. The API answers a wrong password with 403 "Incorrect password"; the page shows "Incorrect password. Please try again." on the field (customer stays signed in). Other errors in an Alert. Same quote query, idempotency key and buyVehicle payload.
- **Receipts** (`components/payment/Receipt.jsx`, `ReceiptPage.jsx`): light card with header (title, number, status), vehicle/service line, details table, workshop table (service), totals table under an ink rule, policy note; Print still calls `window.print()`. Print CSS (`index.css`): when a receipt is on the page only the receipt prints, on white, with the site header, menus, account navigation and footer hidden and the Print button hidden; the AutoEdge mark appears in print only. The page now has its h1 ("Receipt"); the duplicate bottom "Back to …" link was folded into the single Back link at the top.
- **Enquiry conversation** (`EnquiryDetailPage.jsx`): header card (subject h1, StatusBadge, category Badge, started/count, deal and purchase links, vehicle card with CarImage, outline Close), thread where every message names its sender in text ("You · Customer" / "<name> · Staff") and its time (`<time>` via accountDates), reply box with the kit Textarea (error on the field) and a split Send Reply; empty thread note, not-found empty state, load error Alert with Retry.
- **Reservation and test-drive cards**: details as label/value rows, StatusBadge, countdown / awaiting line with a clock icon, declined reason as an error Alert, exactly one primary split button per card (reservation: Complete purchase when active, My purchases when converted, else View Receipt; test drive: View Car), Cancel as an outline button, other links as text links (44px).
- **Dates on public pages:** `utils/localDates.js` (parseApiDate → local time, no zone names) is the shared helper; `accountDates.js` builds on it. Car detail review dates use `formatLocalDate`. The deal page hold expiry used `timeStyle: 'long'` ("GMT+5"); it now uses `formatAccountDayAtTime`. No other storefront text shows a zone name.

### 18.4 Phase 8 fixes

Kit dialog footer sizes buttons to their labels (stack below 480px). Shared `.ae-page-head` / `.ae-select` for account page headers. Lining numerals on the serif font. One account date format ("Nov 28, 2026, 4:53 PM"). Wallet statement: cards below 1280px, table with reference-under-date above; only car names and "Deal #N" are links. Service booking steps 2–4 and success on kit chips, option cards and Alerts. Trade-in thumbnails preview from the chosen files with a shield fallback. New kit icons: Car, Calendar, User, Message, Bell, Receipt, Tag. Details in DECISIONS.md.

### 18.5 Phase 8c

Confirm dialogs at medium width (buttons side by side from 480px); phone dialogs are content-height bottom sheets. Lining numerals on the whole document. `formatAccountTime` for API clock strings; `formatPurchaseDate` for purchase cards. Converted badge = success; receipts use StatusBadge. Purchase terms in an `.ae-disclosure` (chevron, Show/Hide). Wishlist stock badge from the kit. See DECISIONS.md.

## 19. Staff portal (`frontend/`) — Phase 9 audit and plan

Direction: no earlier decision fixed the staff look beyond "light theme with the same tokens, left sidebar grouped as today" (section 4.3), so the owner's default applies: **night sidebar with the shield lockup, white content area, red active marker**, slanted buttons (split primary), Playfair page titles with lining numerals, Inter everywhere else; tabular figures only on the sans font (tables, money).

### 19.1 Pages and roles (routes unchanged)

Roles: M manager, S sales_executive, T technician, R receptionist (route guards in `router/AppRouter.jsx`, menu filtered by `hasModuleAccess`).

| Route | Page | Roles | Phase |
|---|---|---|---|
| /login | LoginPage | public | 9a |
| /change-password | ChangePasswordPage | signed in | 9a |
| shell (sidebar, top bar, module tabs) | PageWrapper / Sidebar / Topbar | all | 9a |
| /dashboard | DashboardPage (KPIs, monthly revenue chart, top sales staff) | M | 9a |
| /vehicles, /vehicles/:id, /vehicles/new, /vehicles/:id/edit | VehiclesPage, VehicleDetailPage (delete: M), VehicleFormPage (M, S) | all / M S | 9a (model page) |
| /today | TodayPage (task queue) | all | 9b |
| /customers (+ new, :id/edit) | CustomersPage, CustomerFormPage | M S R | 9b |
| /test-drives (+ new, :id/edit) | TestDrivesPage, TestDriveFormPage | M S R | 9b |
| /deals, /deals/:id | DealsPage | M S | 9b |
| /sales, /sales/new | SalesPage, SaleFormPage (+ SalesAssistance) | M S | 9b |
| /reservations | ReservationsStaffPage | M S R | 9b |
| /service (+ new, :id/edit) | ServicePage, ServiceFormPage | M T R (edit M T) | 9b |
| /service-bookings | ServiceBookingsStaffPage | M T R | 9b |
| /commissions | CommissionsPage (+ CommissionLineChart) | M S | 9b |
| /trade-ins | TradeInsPage (+ AcquisitionPanel) | M S | 9b |
| /restock-priority | RestockPriorityPage | M S | 9b |
| /reviews | ReviewModerationPage | M | 9b |
| /enquiries, /enquiries/:id | EnquiriesPage, EnquiryThreadPage | M S R | 9b |
| /email-log | EmailLogPage | M | 9b |
| /staff (+ new, :id, :id/edit, technicians/:id) | StaffPage, StaffDetailPage, StaffFormPage, TechnicianDetailPage | M | 9b |
| /access-unavailable | inline message | signed in | 9b |

### 19.2 Shared patterns (built once in 9a)

- **Kit (packages/ui-kit, synced):** `DataTable` (sticky header, hairline rows, hover, right-aligned tabular money, sortable headers with aria-sort, keyboard-openable rows, card list below 768px when more than four columns), `StatCard` (serif value with lining numerals), `EmptyState`, helpers `nextSort / ariaSort / usesCardList / rangeText / pageWindow` (Vitest), `utils/displayDates.js` (one display format for both apps; Vitest). Existing kit pieces used: SlantButton, Input/PasswordInput (underline on login), boxed `.input` look, Modal, Alert, Toast, Badge, Skeleton, IconButton, Pagination, Logo.
- **Staff components (frontend/src/components):** `PageHeader` (single serif h1, eyebrow, description, actions), `FilterBar` + `SearchField` + `FilterSelect`, `ErrorState` (Alert + Retry), and the legacy components rebuilt with the same props so 9b pages inherit them: `DataTable` (→ kit DataTable + Pagination), `StatusBadge` (kit Badge, icon + text), `EmptyState`, `LoadingSpinner` (skeleton rows), `ConfirmDialog` (kit Modal), `BackButton`, `ErrorBoundary`.
- **Palette switch:** the legacy Tailwind names (`bg-*`, `text-*`, `accent-blue*`, `status-*`) point at the light palette; old light "-400" text shades are darkened, so 9b pages are already light and readable before their rebuild.

### 19.3 Problems found (before 9a)

- Dark theme throughout; blue accent; emoji-free but icon-only buttons in places (image list actions had only `title`).
- Two titles per page (the top bar rendered an `h1` and most pages another heading); top bar titles only for 7 routes ("AutoEdge" elsewhere). Several pages have no `h1`, `DealsPage` has two.
- Dates through `new Date(x).toLocale…` (naive UTC read as local time) in `utils/formatters.js` and 36 direct calls; `hour: "2-digit"` gave "09:00 AM".
- Lists had no error state (a failed load looked like an empty list); vehicle delete failures were silent.
- Form labels not associated with inputs (VehicleFormPage `Field`), errors text-only.
- Leftover Vite template CSS (`App.css`, not imported).

### 19.4 9a as built

Shell (night sidebar with Logo lockup, red left marker on the active item, module search, user block; drawer below 1024px; white top bar with the section title as plain text, user name, role badge, Logout), Login and Change password (storefront split layout, wrong credentials on the password field with an icon), Dashboard (kit StatCards, recoloured charts, per-widget loading / empty / error with Retry), Vehicles list / detail / form (DataTable, FilterBar, page-size select and page buttons, publish toggle with a Toast, delete confirmation in the kit Modal with an error Alert when the delete fails). `formatters.formatDate/formatDateTime` now use `displayDates` ("Nov 28, 2026" / "Nov 28, 2026, 4:53 PM", local time), so every page that used them is converted.

### 19.5 9a fixes (rules for every staff list and page in 9b)

- **Tables fit their container, never sideways scrolling.** The kit DataTable measures its own container (not the screen). Below `minTableWidth` it shows the card list; it also measures the table's narrowest possible width (min-content) and shows cards whenever the container is narrower than that (not sticky: the table returns when there is room). Columns can be marked `hideNarrow` (dropped below `narrowWidth`, default `minTableWidth + 240`). Helper `tableLayout(columns, width, {minTableWidth, narrowWidth})` (Vitest). Legacy `components/common/DataTable` passes `minTableWidth` and `hideNarrow` through.
- **Every row shows how to open it:** a trailing "View ›" marker (visible without scrolling; screen-reader header "Open"); rows are focusable and Enter opens them (`rowLabel` names the action). Cards have the same "View ›" in their title button.
- **Sort chevron** sits right after the label on every sortable header, also on right-aligned columns; `aria-sort` on the header cell.
- **Vehicles list:** one "Vehicle" cell (make + model bold; year · colour · condition small and muted below), then Price, Stock, Status, Storefront, View. `minTableWidth={760}`: table at 1280 (content about 950px), cards at 1024, 768 and 390. Sorts that lost their header (model, year, colour, condition, status…) stay available in a "Sort:" select plus an order select (also the only sort control in card mode).
- **Money:** `formatCurrency` always shows two decimals ("$497.50", "$28,500.00"); `formatCurrencyOrDash` shows "—" for no amount; `formatCurrencyWhole` ("$77,400") is for big stat cards only. Local money formatters in reservations, restock, service bookings, trade-ins, deals, sales assistance and the chart tooltips now use these helpers.
- **Charts** render inside `components/charts/ChartFrame` (measures after layout, draws only with a real width via `chartSize`, Vitest); `data-chart-ready="true"` once the bars finish animating (600 ms); the chart has an accessible label listing its values.
- **Detail rows:** `components/common/DetailList` (with `detailValue`, Vitest) shows "—" for null, undefined, NaN and blank strings. Use it for every detail page in 9b.
- **Form placeholders** read "e.g. …" in the placeholder colour (`ink-muted`, 6:1 on white); typed values are full ink.
- **Dark scroll areas:** `.ae-scroll-dark` (base.css) gives the sidebar and the drawer a thin dark scrollbar (track #14171C, thumb #3A3F47).
- **Drawer:** the overlay can only mount below 1024px (`isDesktop` guard in PageWrapper), even when something opens it at desktop width.

### 19.6 9b as built (sales side)

Pages: Today; Deals (list + detail with timeline); Test drives (list + form); Sales and pickups; Record sale; Reservations; Commissions; Enquiries (list + thread); Customers (list + form). Every page has one h1 (PageHeader), kit DataTable lists (table at 1280, card list on narrow screens; secondary columns `hideNarrow`; "View ›" where rows open something), FilterBar, ErrorState instead of the list on load failure, EmptyState, skeleton loading.

- **New shared staff pieces:** `FormField` (label wraps the control, red "*" plus "(required)" for screen readers, hint, icon + text error), `Panel` (white card with a serif h2), `Disclosure` (kit `<details>` with Show/Hide), `TotalsList` (storefront checkout totals ending in a bold total), `utils/countdowns.js` (`testDriveCountdown`, `reservationExpiryLabel`, `taskArea`; Vitest in both zones), `utils/commissionTotals.js` (Vitest). StatusBadge knows Active, Converted, Expired, Open, Answered, Closed, Awaiting pickup, Awaiting payment verification, Collected.
- **Kit DataTable:** `wide` columns span the whole card in the card list (Sales "Pickup" forms). A width measurement only counts for the column set it was taken with, so dropping hide-when-narrow columns is tried before falling back to cards.
- **Buttons with icons** use the kit Button `icon` / `iconRight` props (an icon passed as a child stacks above the label). Form action rows reuse `.ae-modal-footer` (stack below 480px with the main button on top; side by side and sized to content from 480px).
- **Dates:** Deals (hold expiry, history), Test drives (date, time, expiry countdown via `apiDate`), Sales (dates, pickup deadline), Record sale (reservation expiry), Reservations (all dates and the hold countdown), Enquiries list and thread (message times, created/updated) all use the shared helpers. Not convertible in the UI: Today task "detail" strings are composed by the backend and may contain a raw date ("Test drive #2 · 2026-12-03") or a 24-hour service time; the deal history "detail" text is also backend text.
- **Commissions totals** are worked out from the commissions shown on the page (no new API call; the summary endpoint is manager-only and was never used by this page).
- **Test-drive form date:** the native date control is intentional; it shows the date in the browser's own format.

### 19.7 9b fixes

- **Empty states** (`utils/listText.emptyText`, Vitest): an active search or filter says so ("No customers match your search.", "No sales match this filter."); the first-time text only shows without one. Deals: "No vehicle deals yet."
- **Errors** (`utils/listText.loadErrorText`, Vitest): one shape, "<Things> could not load. Please try again." with Retry; no technical text. Detail pages (deal, enquiry thread, customer, test drive, sale receipt) keep their page header and Back link above the error. Count lines ("8 total reservations", "7 total enquiries") are hidden while loading or after a failed load.
- **Commissions:** "Totals for this page".
- **Enquiries:** "Assign to me" never wraps (compact button, no-wrap column).
- **Tables:** no inner scroll area; the page scrolls and the header sticks below the top bar (`--ae-sticky-top`, 4rem in the staff shell). Emails truncate with "…" and show in full as a tooltip (Reservations, Customers); Reservations vehicle names stay on one line at 1280.
- **Record sale:** Sale price and Discount show two decimals after leaving the field (`moneyInputValue`, Vitest); the number sent is unchanged.
- **Today:** a bare ISO date inside backend-written task text shows as "Dec 3, 2026" (`formatBareDatesInText` through `displayDates`/`apiDate`, calendar day, no zone shift; Vitest). Other backend text is untouched.
- **Enquiry thread:** up to three messages the box fits its content; longer threads scroll inside the box (never the page) and open at the newest message with the top edge in view.
- **Disabled slanted buttons** (kit, both apps): opacity 0.45 with a not-allowed cursor and `aria-disabled`; full colour once enabled (Send reply, Decline).
- **9b fixes 2:** Enquiries is a table again at 1280 (row action "Assign" with an icon, accessible name "Assign to me: <subject>"); the sale receipt error page follows the detail pattern ("Back to sales", "Sale #<id>", error with Retry).

### 19.8 Phase 9c (remaining staff pages)

Pages rebuilt on the kit with the 9b patterns (single h1 PageHeader with section label, FilterBar, kit DataTable that is a table at 1280 and a card list below the fit width, "View ›" where rows open something, ErrorState only on load failure, EmptyState with filter-aware text, kit Modal/Drawer, Toast, FormField, Panel, Disclosure, DetailList):

- **Trade-ins** (list, detail dialog with photos in the kit Lightbox, Make offer dialog with two-decimal money, acquisition panel: inspection appointment, inspection/terms, physical intake, standalone acquisition payment, resale listing; same field names and requests).
- **Restock priority** (rank with a priority badge: icon + text + colour; restock dialog; summary footer).
- **Reviews** (visibility and rating filters, star ratings with "4 out of 5 stars" text, detail dialog, Hide/Show).
- **Workshop jobs** (list, create/edit form with parts; technicians see their own jobs from the API).
- **Service bookings** (status chips, detail in the kit Drawer, confirm dialog with technician choice and specialty hint; dates "Nov 30, 2026 at 9:00 AM").
- **Email log** (test email panel, status chips, dates "Nov 28, 2026, 5:31 PM"; the expanding row became a detail dialog with the same message and Retry).
- **Staff** (users and technicians lists with the enquiry switch, create/edit form, detail with password reset and deactivate/delete, technician profile with day chips and skill tags).
- **Access unavailable** page (shown when an account has no modules; other blocked modules still redirect to the role's home page).
- Leftovers fixed: the Vehicle form image list and ErrorBoundary text used old colour names. **No staff screen uses the old palette names any more.** The unused staff `ImageLightbox` was removed (kit Lightbox instead).

Shared additions: `StarRating`, `utils/listText` (`starRatingText`, `dateAtTime`; Vitest), StatusBadge names for trade-ins, bookings, email log, reviews and accounts. Kit DataTable measures again after web fonts load (a measurement taken with fallback fonts could pick the wrong layout).

Intentionally unchanged: no confirmation added where none existed (Hide review, trade-in Review/Offer, restock, part removal); rows without a detail view (Restock) end with their action instead of "View ›"; booking technician lists are not filtered by specialty in the UI (the backend validates, as before); the native date and datetime controls stay (browser format).

#### 19.8.1 Phase 9c fixes

- **Table or cards is a CSS rule (deterministic).** The kit DataTable renders the table and the card list; the wrapper is a size container (`.ae-dt` in base.css) and shows the table when it is at least 880px wide (about 950px of content at 1280 with the sidebar) and the card list below that (1024, 768, 390). `hideNarrow` columns are hidden by CSS under 1100px. No JavaScript measurement, so loads cannot flip between table and cards. The old measuring code, `minTableWidth`/`narrowWidth` and `tableLayout` are gone. Test: every staff list (16) is loaded five times at 1280 and must show the table, no card list and no horizontal overflow; 1024/768/390 must show cards.
- **Long cells:** `ae-cell-clip` = one line with "…" in the table, up to two lines in the card list (full text in the title / detail dialog).
- **Email log:** created/sent dates never wrap (`whitespace-nowrap`), subject up to two lines in cards.
- **Service bookings:** columns Booking (name on one line, "#id · phone" with the phone never split), Service (vehicle under it), Date & time, Technician, Status, Action, View ›; Requires and Fee are hide-when-narrow (shown in cards and the dialog). The detail is the centred kit dialog (sheet on phones) with Close and "Confirm this booking".
- **Trade-ins:** name and estimate on one line with space before the estimate; photos that fail to load show an icon with "Photo unavailable" (alt text). The local seed photos are placeholder URLs on Cloudinary's public "demo" account and the test browser blocks Cloudinary, so they never load locally; the viewer works. A Submitted / Under Review trade-in has "Make offer" in its detail dialog.
- **Assigned technician:** the edit forms (workshop job, test drive) fill in the saved values only after their option lists have loaded, so a select never falls back to "Unassigned". Test: the job edit form opened six times (three with a 1.8 s delayed option list) always shows the saved technician, and Update job without touching it keeps the technician. Parts: 12px above the add-part fields; rows have a short "Remove" button (part name in aria-label).
- **Staff forms** (add, edit, password reset, technician profile): `noValidate` and inline validation (`utils/staffValidation.js`, Vitest): full name required, valid email, password of 8+ characters with a letter and a number, passwords match; icon + text under the field, red field (`.input[aria-invalid=true]`), first invalid field focused. Module access notes "Greyed modules are not available for this role." (the role preset caps them; managers: "Managers always have full access to every module."). Technician profile links "View staff account ›".
- **9c fixes 2:** one page size (10) on every list; kit table cells use 12px side padding; Trade-ins actions stay on one line (table rows equal height) and the card fields have a 24px gap; Workshop jobs shows Customer and Est. cost at 1280; kit Modal is at most 85vh tall from 640px up, with the body scrolling.
- **Pagination on every list:** shared `ListFooter` ("Showing 11–20 of 25 customers" + kit Pagination, which now has page-number buttons). Server-side (API total): Vehicles, Reservations, Enquiries, Trade-ins, Reviews, Service bookings, Email log. Browser-side (endpoint has no total or returns everything; the list is read once and paged with `pageSlice`, Vitest): Customers, Test drives, Sales and pickups, Commissions, Workshop jobs, Staff users (users endpoint maximum 200), Technicians, Restock priority, Deals (all 50-item chunks read, then paged). Filters and searches go back to page 1. Checked with 25+ records per list on a throwaway copy of the local database.
