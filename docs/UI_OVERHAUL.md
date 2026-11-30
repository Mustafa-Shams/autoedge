# AutoEdge UI/UX Overhaul — Master Guide for Claude Code

Read this whole file before doing anything. Work on a new branch `ui-overhaul` created from `main`.
This is a **visual and interaction rebuild only**. The workflow, backend, database, API contracts and business rules are FINAL and must not change.

---

## 0. Ground rules (hard)

1. **No backend changes.** Do not touch `backend/`, Alembic, scripts, env files, or any API request/response shape. If a UI idea needs new data, STOP and tell me instead of adding it.
2. **All existing features, routes, forms, validations and API calls must keep working.** Restyle and re-lay-out; never remove a feature to make a page prettier. Keep `data-testid`s, route paths and query-param names.
3. **Style inspiration only. Do NOT copy anything from the reference site (formulaauto.dk):** no logo, shield, brand names (Formula, Ferrari, Maserati), text/copy, Danish text, photos, or icons. Everything must be AutoEdge's own: our name, an original simple wordmark/monogram (SVG), our own copy in English, our own images (Cloudinary / existing placeholders).
4. **Reference screenshots** (if I put them in `docs/ui-reference/`) are for looking at only. They must be in `.gitignore` and never committed or shipped.
5. **Do not invent features or fake content.** If a section in the reference has no equivalent in our project (news, events, Instagram, leasing, racing, jobs, partner-country switcher, PDF flyers, credit assessment, TV/video channel), **skip it**. Don't add placeholder lorem ipsum or fake numbers.
6. **Windows/PowerShell:** use `npm.cmd`, not `npm`.
7. **Never push.** Commit at the end of every phase on `ui-overhaul`. No force operations. I will push.
8. Follow `CLAUDE.md` / `AGENTS.md` safety rules. Never print or commit secrets.
9. After every phase: run the frontend builds and lint for BOTH `frontend/` and `storefront/`, and the backend tests once (they must stay green, 201+). Then verify visually (see section 12) and report.

---

## 1. Design direction ("what we are copying is the *feel*")

Premium Italian-dealership feel: lots of white space, big serif uppercase headlines, thin hairlines, small tracked uppercase labels, slanted (parallelogram) buttons with a coloured stripe, dark studio-style photo cards, a dark textured footer, and a full-screen overlay menu with huge numbered serif links.

### 1.1 New colour palette (different from the reference — do NOT use red/green)

Define as design tokens (Tailwind theme + CSS variables). **No hex values inside components**, only token names, so I can re-theme in one file.

| Token | Value | Use |
|---|---|---|
| `paper` | `#FBFAF7` | page background |
| `surface` | `#FFFFFF` | cards, modals |
| `ink` | `#111418` | main text, dark buttons |
| `ink-muted` | `#5B6470` | secondary text |
| `line` | `#E6E2DA` | hairlines, card borders |
| `night` | `#0F1419` | dark sections, footer, hero overlay |
| `night-2` | `#161D25` | footer panels (subtle tile texture) |
| `accent` | `#0B6E6E` (deep teal) | primary buttons, menu square, links, active states |
| `accent-hover` | `#095858` | hover/pressed |
| `stripe` | `#E3A72F` (amber) | the small stripe on slanted buttons, thin highlights |
| `focus` | `#1F6FEB` | keyboard focus ring |
| semantic: `success`, `warning`, `danger`, `info` | distinct from accent | status badges only — never reuse `accent` for errors |

Contrast rules: body text ≥ 4.5:1, large text ≥ 3:1, every interactive element has a visible keyboard focus ring. Check `accent` text on `paper` and white text on `accent`.

### 1.2 Typography

- Headings: an elegant serif (suggest **Playfair Display** or **Cormorant Garamond**), UPPERCASE for hero/section titles, tight line-height, generous size (hero `clamp(2.5rem, 6vw, 5.5rem)`).
- Body/UI: clean sans (suggest **Inter**). Small labels: 11–12px, uppercase, letter-spacing ~0.12em.
- Self-host fonts (e.g. `@fontsource/*`), no external CDN. Preload the heading font, `font-display: swap`.

### 1.3 Layout language

- Max content width ~1280px, wide side gutters on desktop, big vertical rhythm (96–140px between sections on desktop).
- Cards: white, 1px `line` border or very soft shadow, no heavy rounded corners (radius 2–4px). Sharp, architectural.
- Hairline dividers; large faint section numbers or labels where the reference uses them.
- Mobile first: everything must work at 360px.

---

## 2. Component and animation catalogue (build once, reuse everywhere)

Create a shared UI kit. Since `frontend/` and `storefront/` are separate apps, put the tokens in a small shared package/folder if the monorepo allows it cleanly (e.g. `packages/ui-tokens` or copy the same `tokens.css` + Tailwind preset into both). Prefer one source of truth. If sharing is messy, duplicate the token file and note it in the docs.

### 2.1 Button variations (all of them, from the reference)

1. **Slanted primary** (`<SlantButton>`): parallelogram (skewX ≈ -12deg, text un-skewed), `accent` fill, white uppercase tracked small text, a **thin `stripe` bar** on the left edge. Used for: Read more, Send, Show more, Go to showroom, Book test drive, Contact.
   - Hover: stripe grows/slides, fill darkens to `accent-hover`, arrow/chevron nudges 4px. Active: scale .98. Disabled/loading: lighter fill + "Loading…" label + spinner (reference shows a faded "loading" state on Show more).
2. **Card solid button** (`<Button variant="solid">`): rectangular `accent` fill, small uppercase, e.g. "Contact".
3. **Card outline button** (`<Button variant="outline">`): thin `ink` border, transparent, uppercase, e.g. "See details". Hover: fills `ink` with white text.
4. **Header outline pill/rect** ("Order service"-style): small, thin border, uppercase tracked. Use for our header CTA (e.g. "Book test drive" or "My account" — pick what exists).
5. **Menu square**: `accent` filled square at the far right of the header, hamburger lines that **animate into an X** when the overlay opens.
6. **Carousel arrows**: small solid `accent` squares with chevrons (prev/next), plus the compact dark "NEXT ›" control used in the image-slider.
7. **Close (X)** icon button for overlay menu and modals.
8. **Text link with underline sweep** for inline links.
9. **Icon button** (zoom/magnifier on the gallery image, wishlist heart, compare).

Every button: min touch target 44px, `:focus-visible` ring, loading and disabled states, works with `<a>` and `<button>`.

### 2.2 Animations (use Framer Motion `motion` or pure CSS; timings 250–700ms, ease-out; never block interaction)

| Animation | Where |
|---|---|
| **Hero slider**: full-screen slides cross-fade with slow zoom (ken-burns), headline lines slide/fade up, pagination dots, bouncing chevron "scroll down" | Home hero |
| **Headline reveal**: serif title fades/slides up on enter | page heroes |
| **Image tiles grid** (3–4 large photo tiles with white gutters): grey placeholder → image fades in; label sits bottom-left; hover darkens/zooms image slightly | Home category tiles |
| **Horizontal car carousel**: drag/scroll with snap, accent arrow button at the right edge, cards slightly stagger in | Home "Newest cars" |
| **Car card hover**: lift 4px, shadow grows, image zooms ~1.04 | listing + carousel |
| **Skeleton loading**: grey blocks (same grid shape) while data/images load, then fade to real content | listing, detail |
| **"Show more"** with text "Showing 33 out of 60 cars" and a thin progress line under it; new cards fade in | Cars listing |
| **Full-screen overlay menu**: slides/fades in, huge numbered serif links (01, 02 …), staggered entrance, hover turns the link `accent` + shows a short underline bar, side column with small links + address/phone, X to close, body scroll locked, Esc closes, focus trapped | global header |
| **Car detail gallery**: large image left, vertical scroll through photos, counter "2 / 9", prev/next, magnifier → zoom/lightbox, keyboard arrows | car detail |
| **Sticky seller dock**: small card fixed at the bottom-right with avatar, name, role and a "Contact" slanted button; slides up after scroll | car detail |
| **Contact modal**: fades in over dark backdrop, split layout (person card left, form right), underline-style inputs, privacy checkbox, slanted Send button | enquiry/contact |
| **Collage sections**: 2–3 overlapping images with a black/white checker-tile accent block next to text; subtle parallax on scroll | About/advisor sections |
| **Scroll reveal**: sections fade/slide up once, 40px, staggered children | all marketing pages |
| **Page transition**: quick fade (≤250ms); optional slim top progress bar on route change | whole app |
| **Dark footer**: textured dark tiles, centered logo, address columns, social icons, "Scroll to the top ▲" | global |

**Accessibility for motion:** wrap everything in a `prefers-reduced-motion` check — reduced motion = instant fades, no zoom/parallax/auto-advance. Auto-advancing hero must pause on hover/focus and have a pause control. Animate only `transform` and `opacity`. No layout shift (CLS).

I could only sample the reference every ~15 seconds, so exact easing/duration are approximate — choose sensible values and keep them as shared tokens (`--ease-out`, `--dur-fast/base/slow`).

---

## 3. Page-by-page mapping (what to build from the reference → our project)

First (Phase 0) list every existing route in `storefront/` and `frontend/` and map it to the table below. If a page here does not exist in our project, **don't create it** unless listed as "optional".

### 3.1 Storefront (public + customer)

| Reference section | Our equivalent | Notes |
|---|---|---|
| Header (thin top bar, centered logo, outline CTA, accent menu square) | Global header | Keep **direct links** to Cars, Compare, Wishlist, Account visible on desktop (customers need them fast); the overlay menu holds the full list. Logged-in state shows account/wallet. |
| Full-screen overlay menu | Global menu | Numbered items: Cars, Trade-in, Test drive, Service/Workshop (if exists), About, Contact, plus Account/Login. |
| Home hero slider + big serif headline + slanted CTA | Home | Slides use our featured cars / hero images. CTA → Cars or Book test drive. |
| 3–4 photo tiles ("Cars for sale", "Workshop", …) | Home tiles | Use only tiles for real features: Cars for sale, Sell/Trade-in, Test drive, Service. |
| "Newest cars" horizontal carousel | Home | Real data from the existing cars API. |
| About/story split (text + large image, "Built on love"-style block) | Home "Why AutoEdge" | Our own copy, short. |
| Cars in Stock: hero banner + 4 filter dropdowns (brand, type, department→ our equivalent such as body type/fuel/price, sort) + grid + Show more | Cars page | Keep **all** existing filters/sort/search/URL params; restyle them as the reference's dropdown bar. Mobile: filters in a drawer. |
| Car card: image (consistent crop), badges, brand label, model, spec row (e.g. power / 0–100 / etc. → our available specs), price, year, mileage, registration, See details + Contact | Car card | Only show fields we actually have. Use a neutral dark-gradient image background so mixed photo sources look consistent. Badges: Reserved / Sold / New (use existing statuses). |
| Car detail: big gallery left, title/price/specs right, key facts row, sticky seller dock, "Contact seller" modal, related cars ("Sorry, we're tempting" carousel) | Car detail | Keep Reserve / Buy / Wishlist / Compare / Test drive / Trade-in actions exactly as they are, restyled. Fix: show car title + image wherever "Vehicle #N" appears. |
| Contact seller modal | Enquiry / test-drive / reserve contact forms | Keep fields, validation, category, honeypot/captcha if present. |
| Service page (intro, advisor card, form, workshop photo) | Service/Workshop page | Only if our project has one. |
| Employees grid (photo, name, role cards) | "Our team" on About | Only if we have staff data to show; otherwise skip. |
| Map + opening hours dark panel | Contact/Visit us | Only if we have showroom address/hours (use static map link or embedded map; no API keys committed). |
| Contact Us page (dark photo, underline form) | Contact | Reuse existing enquiry endpoint. |
| Footer | Global footer | Dark, textured, logo, address/phone/email from our data, links, "Scroll to top". |
| **SKIP:** news, events/calendar, Instagram feed, Formula TV, leasing/flex-leasing, racing, formula storage/arte packages, jobs/employees recruiting, partner-country switch, PDF flyers, credit assessment | — | Not in our product. |

### 3.2 Customer account area (not in the reference — adapt the *style*)

Deals (journey stages), Purchases, Wallet, Checkout/bank card modal, PIN hint, Trade-in status, Enquiries, Reservations.
Use the same tokens, serif page titles, hairline cards, slanted primary buttons for the main action, and clear step/stage indicators. Prioritise clarity over decoration: no hero animations here, only subtle transitions. Money, dates and status must be easy to scan.

### 3.3 Staff portal (`frontend/`) — functional variant

Same tokens, fonts and button family, but a **work-focused layout**: left sidebar or compact top bar, dense tables, filters, status badges, the Today queue, Deals, Sales Assistance, Trade-in acquisition panel, Inventory, Email Log, Reports.
No full-screen overlay menu, no hero, no heavy animation. Keep tables readable (sticky header, zebra or hairlines, 44px rows), forms in a consistent grid, clear loading/empty/error states.

---

## 4. Known bugs to fix during this overhaul

1. **Timezone bug:** naive UTC timestamps display 5 hours off in UTC+5 (storefront "time ago", staff countdowns, Email Log). Fix at the **root in one central place** (a single date-parsing/formatting util that treats backend timestamps as UTC, e.g. append `Z` when missing) and use it everywhere. Add a unit test that fails when run with `TZ=Asia/Karachi` before the fix and passes after.
2. Doubled "Back" link on the deal detail page.
3. Reservation card shows "Vehicle #N" instead of car title + image.
4. Low-contrast text and missing focus rings found earlier (fixed by the new tokens — verify).

---

## 5. Phases (do them in order; commit after each; report after each)

### Phase 0 — Audit and spec (NO code changes yet except docs)
- Create branch `ui-overhaul` from `main`.
- Inventory: every route/page/component in `storefront/` and `frontend/`, current styling approach (Tailwind config, global CSS, any component library), fonts, images, existing `data-testid`s.
- Take **baseline screenshots** of key pages at 390 / 768 / 1280 / 1920 px (see section 12). Store in `ui-shots/baseline/` (gitignored).
- Write `docs/UI_SPEC.md`: final token table, font choices, component list, page mapping (which of our pages map to which reference section), what is skipped and why, motion rules, a risk list.
- **STOP and show me the spec.** Wait for my "go".

### Phase 1 — Design foundation
- Tokens (Tailwind theme + CSS variables), fonts (self-hosted), base styles, focus ring, reduced-motion handling, container/section/spacing utilities.
- Primitives: `Button` (solid/outline/ghost), `SlantButton`, `IconButton`, `Input/Select/Textarea/Checkbox` (underline style), `Modal`, `Drawer`, `Card`, `Badge`, `Skeleton`, `Reveal`, `SectionTitle`, `Tag/Label`, `Pagination/ShowMore`, `Carousel`, `Lightbox`.
- A hidden dev route `/__ui` (dev only, not in production build) showing every component and state (default, hover, focus, disabled, loading) for review.
- Commit.

### Phase 2 — Storefront shell
- Header (thin top bar, centered wordmark, direct links, outline CTA, accent menu square with X animation), overlay menu, footer, scroll-to-top, page transition + progress bar, sticky contact dock (where relevant).
- Commit. **Show me screenshots (desktop + mobile) and wait for feedback before Phase 3.**

### Phase 3 — Home
Hero slider → category tiles → newest cars carousel → "Why AutoEdge" split → CTA band. Skeletons for loading. Commit.

### Phase 4 — Cars listing
Banner hero, filter bar, grid, card design, Show more with "Showing X out of Y" + progress line, skeletons, empty and error states, URL-synced filters, mobile filter drawer. Commit.

### Phase 5 — Car detail
Gallery + lightbox + counter, spec/facts panel, sticky seller dock, contact modal, existing actions (reserve/buy/wishlist/compare/test drive/trade-in) restyled, related cars carousel. Commit.

### Phase 6 — Forms and modals
Enquiry, test drive, trade-in, login/register, checkout and card modal: underline inputs, inline validation, accessible error text, slanted submit, success states. Commit.

### Phase 7 — Other public pages (only those that exist)
Service/Workshop, Trade-in info, About (+ team grid if data exists), Contact/Visit us (map + hours). Commit.

### Phase 8 — Customer account area
Deals (with stage tracker), Purchases, Wallet, Reservations, Trade-in status, Enquiries. Fix the "Vehicle #N" and doubled-Back bugs here. Commit.

### Phase 9 — Staff portal
Layout shell, Today, Deals, Sales Assistance, Trade-in acquisition, Inventory, Email Log, Reports, all tables/forms. Fix the timezone bug centrally if not already done. Commit.

Status (2026-11-29): Phase 9 done in parts 9a, 9b and 9c with fixes (see UI_SPEC 19). Every staff page is on the kit; the central timezone helper is in use.

### Phase 10 — QA and polish
- Full responsive pass (360 → 1920), keyboard-only pass, focus order, contrast, reduced-motion, Lighthouse (Performance ≥ 85 mobile on Home and Cars, Accessibility ≥ 95), image sizes/lazy loading, no console errors, no layout shift.
- Update `docs/HANDOFF.md`, `docs/DECISIONS.md`, add `docs/UI_SPEC.md` final state and a short `docs/DEMO.md` refresh. Commit.

---

## 6. Performance rules

- Lazy-load images (`loading="lazy"`, width/height or aspect-ratio to prevent shift); use Cloudinary transformations (`f_auto,q_auto,w_…`) for responsive sizes.
- Code-split routes; don't ship animation libraries to pages that don't need them.
- Hero image: preload the first slide only. Avoid autoplaying video.
- The reference shows grey empty blocks while loading — use proper skeletons and fast first paint instead.

## 7. Accessibility rules

Semantic landmarks, one `h1` per page, labelled form fields, error text tied with `aria-describedby`, `aria-live` for filter result counts, menu/modals with focus trap + Esc + return focus, carousels operable by keyboard, alt text from car title, colour never the only signal.

## 8. Responsive rules

Mobile: single-column cards, filter drawer, header collapses to wordmark + menu square, sticky seller dock becomes a bottom bar with Call/Contact, gallery swipeable. Tablet: 2 columns. Desktop: 3 columns (4 on ≥1600).

## 9. What I (the user) will check at each gate

Looks premium and consistent, nothing from the reference copied, all old features still reachable, no broken flows (browse → car → reserve/buy → deal → account), staff portal still efficient.

## 10. Definition of done

- Backend untouched; backend tests green; both frontends build and lint clean.
- Every phase committed on `ui-overhaul`, not pushed.
- Screenshots (before/after) of each main page in `ui-shots/` (gitignored).
- Timezone bug fixed with a failing-then-passing test.
- Docs updated.

## 11. Report format after every phase

1. What changed (files/components, 5–10 bullets).
2. Screenshots list (paths) at 390 and 1280.
3. Commands run + results (build, lint, tests).
4. Anything skipped or uncertain, and any decision I need to make.
5. Next phase, one line.

## 12. How to verify visually

Run the dev servers, then use a headless browser (Playwright) to open each page at 390 / 768 / 1280 / 1920 wide and save PNGs to `ui-shots/<phase>/`. Look at them yourself and fix obvious problems before reporting. If Playwright cannot be installed, say so and give me the exact local URLs and a checklist to review manually. Never claim a page looks right without having looked at it.
