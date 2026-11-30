# UI gap audit (B1) — what is still not on the new UI

Branch `email-new-ui`, 2026-11-30. Read-only survey; the B2 column says what B2 then did. Screenshots: `docs/UI_MIGRATION/`.

## What "new UI" means here

- **One design system for both apps.** `packages/ui-tokens/tokens.json` (theme G, Italian tricolour) is the single source; `node packages/sync.mjs` copies it into `storefront/` (Tailwind v4 `@theme`), `frontend/` (Tailwind v3 `tailwind.ae-tokens.js`) and `backend/app/emails/`. The staff portal follows the **same tokens** (UI_SPEC section 0: "One light theme for both apps"); its intended differences are layout only (night sidebar, `#F5F5F6` page background behind white panels, denser tables).
- **Light only.** Neither app has a dark mode (UI_SPEC 0). The only dark-mode behaviour in the product is in emails (Part A). "Keep light/dark behaviour where it exists" therefore applies to emails only.
- Components: `packages/ui-kit` (copied to `src/ui/kit`). Rules: UI_SPEC section 0 (fonts Playfair Display / Inter, radius 2px/4px, red accent, slanted buttons, kit states).

## Summary

The overhaul (Phases 0–10) moved every page to theme G, so nothing renders the **old dark/blue look** any more; the earlier phases remapped the old class names to the new palette instead of removing them. What remains is (1) colour values that live outside `tokens.json` (a legacy palette in both apps), (2) a few one-off hex values in components, (3) 8px "rounded-lg" corners left on customer account pages (the kit uses 2px/4px), (4) customer account controls that are hand-built rather than kit components ("style only" in Phase 8), and (5) copy-tone leftovers. Backend: no server-rendered HTML or PDF except emails (done in Part A) and FastAPI's own `/docs` and `/redoc` pages.

## Gaps

Risk: low = colour/radius swap with an exact or near-exact token; medium = visible restyle of a control; high = changes structure or behaviour. "Decision" = needs the owner before it is touched.

| # | Where | What is old | Should become | Risk | Decision? | B2 |
|---|---|---|---|---|---|---|
| 1 | `storefront/src/index.css` `@theme` legacy aliases (`bg-primary`, `bg-card`, `bg-border`, `text-primary/secondary/muted`) | Hex copies of token values (#FFFFFF, #E6E6E6, #1A1A1A, #5B6470) | `var(--ae-paper/surface/line/ink/ink-muted)` (same colours) | low | no | **Fixed** (no visible change) |
| 2 | `frontend/tailwind.config.js` legacy aliases `bg.card`, `bg.border`, `text.*` | Same hex copies | `rgb(var(--ae-…-rgb) / <alpha-value>)` | low | no | **Fixed** (no visible change) |
| 3 | `storefront/src/index.css` `--font-family-sans: "Inter", system-ui` | Hard-coded font stack (a Tailwind v3 name; v4 never reads it) | removed; body already uses `--ae-font-sans` | low | no | **Fixed** (no visible change) |
| 4 | Legacy palette **not in tokens**: `#F5F5F6` (elevated / staff page background, both apps), status text shades `#17652F` `#7A4F00` `#6D28D9` `#A61B1B` (storefront `status-*`, staff `status-*` and `green/amber/yellow/red/purple/teal/blue/gray-400`), `#0F6B66`, bank card faces `#8A0C18→#3A050B`, scrollbar tints `#EFEFEF #B3B8BF` (both `index.css`), dark scrollbar `#14171C #3A3F47 #59606B` (`base.css`) | Colours outside the single source (deliberately tuned for contrast in Phases 8/9a) | (a) add them to `tokens.json` under names such as `paper-2`, `status-*-text`, `scroll-*` with the **same values** (no visible change), or (b) replace with the nearest existing tokens (`success`/`warning`/`danger`/`info`, visible shift) | low/medium | **yes** | **Fixed (Q1 a)**: new tokens `paper-2`, `status-available/reserved/sold/cancelled/scheduled`, `card-front-end`, `scroll-track`, `scroll-thumb`, `scroll-dark-track/thumb/thumb-hover` with the same values; `card-front` = `accent-hover`, scrollbar hover = `logo-silver`, staff `scheduled`/`blue-400` = `info`; the unused staff `teal-400` override was dropped. No hex left in either app or the staff Tailwind config |
| 5 | `storefront/src/components/common/StarRating.jsx` half star | Old dark-theme slate `#4A4F6A` for the empty half | `var(--ae-ink-muted)`, the colour of the empty stars beside it | low | no | **Fixed** |
| 6 | `frontend/src/components/common/StarRating.jsx` | `fill-[#8A5A00]` | `fill-warning text-warning` (same value, token) | low | no | **Fixed** (no visible change) |
| 7 | `frontend/src/components/charts/SalesBarChart.jsx` | `#E6E6E6`, `#5B6470`, `#B0101E` typed in | `var(--ae-line/ink-muted/accent)` | low | no | **Fixed** (no visible change) |
| 8 | `frontend/src/components/charts/CommissionLineChart.jsx` (not imported anywhere) | Old Tailwind green `#22C55E` line, hex grid/ticks | tokens (`success`, `line`, `ink-muted`) | low | delete? Q4 | **Deleted (Q4 a)** |
| 9 | `storefront/src/pages/public/ComparePage.jsx` sticky label cell | `bg-[#FDF7F7]`, a hand-mixed tint that does not match the row's `bg-accent/[0.04]` | the same tint mixed from tokens, opaque: `color-mix(accent 4%, paper)` | low | no | **Fixed** |
| 10 | Customer account pages (`BankPage`, `EnquiriesPage`, `GaragePage`, `NewServiceBookingPage`, `NewTradeInPage`, `ReviewsPage`, `ServiceBookingsPage`, `TradeInsPage`) | `rounded-lg` (8px) panels, chips, tabs and buttons | `rounded-ae` (4px), the kit card/control radius | low | no | **Fixed** |
| 11 | `frontend/src/pages/vehicles/VehicleFormPage.jsx` | `rounded-lg` image chips; `hover:text-amber-400` (legacy shade) on the "make primary" star | `rounded-ae`; `hover:text-warning` | low | no | **Fixed** |
| 12 | `storefront/src/components/payment/BankCard.jsx` | 16px (`rounded-2xl`) card face, 8px chip | Kept: it draws a physical bank card, whose round corners are the point | — | **yes** | **Kept (Q2 a)** |
| 13 | Customer account controls built by hand: status filter tabs (Enquiries, Service bookings), Previous/Next paging (Bank, Service bookings), review edit form inputs and buttons (Reviews), accept/decline buttons (Trade-ins), garage card buttons | Not kit components (`Button`, `Pagination`/`ListFooter`, `Input`/`Textarea`); review edit labels are not tied to their fields | Kit components, as the staff portal and the public pages use | medium–high (markup and accessibility change, not only colour) | **yes** (Phase 8 was agreed as "style only" for the account area) | **Not in this branch (Q3)**: separate task T1 below, after the expo |
| 14 | Copy tone: account menu "Test Drives", "Trade-Ins", "Service Bookings" (beside "My deals", "Demo wallet"); "Save Changes" on Reviews | Title Case | Sentence case like the rest of the UI | low | yes (copy, not visual) | **Fixed (Q5 a)** |
| 15 | Unused components with old styling: `storefront/src/components/forms/PasswordField.jsx`, `storefront/src/components/cars/StockBadge.jsx`, `frontend/src/components/charts/CommissionLineChart.jsx` | Dead code | Delete | low | yes | **Deleted (Q4 a)**: nothing imported them |
| 16 | `storefront/index.html`, `frontend/index.html` | No `<meta name="theme-color">` | Add one, generated from tokens by `sync.mjs` (white `paper` or `night`) | low | yes (which colour) | **Fixed (Q6 a)**: `sync.mjs` writes `<meta name="theme-color" content="<paper>">` into both `index.html` |
| 17 | Storefront has no error boundary (a crash shows a blank page); the staff portal has one | Missing error state | Kit-styled error page like the staff `ErrorBoundary` | medium (new behaviour) | yes | **Fixed (Q7)**: `components/common/ErrorBoundary.jsx`, see below |
| 18 | `*/src/dev/UiGallery.jsx` | Hex values in the dev-only `/__ui` gallery placeholders | — (dev only, never shipped) | — | no | Not a gap |
| 19 | FastAPI `/docs`, `/redoc` | Swagger UI's own look | — (developer tool, not product UI) | — | no | Not a gap |

Checked and already on the new UI: storefront 404 page, staff `ErrorBoundary`, receipt print view (`Receipt.jsx`, print CSS), favicons/apple-touch icon/og image (synced from `packages/ui-kit/brand`), toasts, dialogs, empty/loading/error states (kit), staff Email log. The staff portal sends unknown routes home (by design, UI_SPEC 0).

## Questions for the owner — answered 2026-11-30

- **Q1 (legacy palette, gap 4):** (a) *recommended:* add the tuned colours to `tokens.json` with their current values, then point both apps at them (no visible change, one source); (b) replace them with the nearest existing tokens (visible shifts in status text and the staff background).
- **Q2 (bank card, gap 12):** (a) *recommended:* keep the rounded card face (it depicts a real card); (b) square it to 4px like other cards.
- **Q3 (account controls, gap 13):** (a) *recommended:* rebuild them with kit components page by page, as a separate task with its own screenshots; (b) leave them hand-built but restyled.
- **Q4 (dead code, gaps 8 and 15):** (a) *recommended:* delete the three unused components; (b) keep them.
- **Q5 (copy, gap 14):** (a) *recommended:* sentence case ("Test drives", "Trade-ins", "Service bookings", "Save changes"); (b) keep.
- **Q6 (theme-color, gap 16):** (a) *recommended:* `paper` white for both apps, written by `sync.mjs`; (b) `night` for the staff portal (matches its sidebar); (c) none.
- **Q7 (storefront error boundary, gap 17):** (a) *recommended:* add one with the kit error state and a "Reload" button; (b) leave as is.

Owner's answers: Q1 (a), Q2 (a) keep, Q3 not in this branch (task T1 below), Q4 (a) delete, Q5 (a), Q6 (a) white, Q7 add it ("Try again" and "Back to home", sentence case, tokens only, 390px, Vitest test, no technical details).

**Q7 as built:** `storefront/src/components/common/ErrorBoundary.jsx`. One boundary wraps the routes inside `<main>` (header, menu and footer stay; it clears itself when the address changes) and one wraps the whole shell (if the header or footer itself fails). The fallback is the kit `EmptyState` with h1 "Something went wrong", the text "This page could not be shown. Please try again, or go back to the home page.", a primary "Try again" (reloads the page, which also recovers from a failed page download after a deploy) and an outline "Back to home" link; the buttons stack below 480px. Only fixed copy is rendered: no error message, stack trace or component name; details go to the browser console only in local development. Test: `ErrorBoundary.test.jsx` (6 tests). Screenshots: `docs/UI_MIGRATION/q7-error-page/` (made with a temporary crash route that was not committed).

## T1 — Account-area controls on kit components (separate task, after the expo)

Not part of `email-new-ui` (owner, Q3). Scope: replace the hand-built controls on the customer account pages with kit components, one page per commit, with before/after screenshots at 390px, tablet and desktop.

| Page | Hand-built today | Kit replacement | Watch out for |
|---|---|---|---|
| `EnquiriesPage`, `ServiceBookingsPage`, `TestDrivesPage` | Status filter pill buttons | One shared filter-tabs pattern (kit `Button` variant or a small kit `Tabs`), `aria-pressed` | Keep the filter values and "page 1 on filter change" |
| `BankPage`, `ServiceBookingsPage` | "Previous / Next" paging with "Page X of Y" | Kit `Pagination` + `rangeText` ("Showing 11–20 of 25 …"), as on staff lists | Server-side paging: keep the same API parameters |
| `ReviewsPage` edit form | Raw `<input>`/`<textarea>` with labels not tied to their fields, a hand-made Save button | Kit `Input`, `Textarea`, `StarRatingInput`, `Button`/`SlantButton`, inline errors | Labels gain `htmlFor` (accessibility fix); the 10-character minimum stays |
| `TradeInsPage` | Accept / decline offer buttons | Kit `Button` (solid / outline) with `ConfirmDialog` unchanged | Keep the confirmation step |
| `GaragePage` | Card action buttons, icon chip | Kit `Button` size sm, `IconButton` | 44px touch targets at 390px |
| All account pages | Legacy class names (`bg-bg-*`, `text-text-*`, `accent-blue*`, `status-*`) | The token class names (`bg-paper-2`, `text-ink`, `text-ink-muted`, `bg-accent`, `text-status-*`) | Values are now identical tokens, so this is a rename with no visible change; do it page by page with the controls |

Done when: every account page uses kit controls, no legacy class names remain in `storefront/src`, the legacy aliases are removed from `storefront/src/index.css`, the colour guard passes, and the UI compliance checklist is ticked with screenshots.

## Guard

`packages/ui-kit/src/colours.test.js` (copied into both apps' `src/ui/kit/`) fails Vitest when a source file under `src/`, or the app's `tailwind.config.js`, contains a hex colour. The only exceptions are the generated token/base CSS and the dev-only gallery (since Q1 there is no legacy-palette exception). Emails have their own guard in `backend/tests/test_email_layout.py`.
