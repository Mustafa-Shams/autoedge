# DECISIONS — AutoEdge Storefront

Record of design decisions made during the storefront extension build (P30–P48).

---

## Decision Log

| # | Date | Phase | Question | Chosen Option | Rationale |
|---|---|---|---|---|---|
| 1 | 2026-11-08 | P30 | Storefront_seed.py location: `backend/database/` or `database/` at repo root? | `backend/database/storefront_seed.py` | Keeps seed alongside schema.sql and seed.sql; script needs backend imports and venv. |
| 2 | 2026-11-08 | P30 | Use separate SQLAlchemy model files or extend existing? | Separate model files per table, shared `__init__.py` | Follows existing codebase convention (one file per model). 25 model files total. |
| 3 | 2026-11-08 | P31 | Storefront framework: same Tailwind v3 as staff dashboard or v4? | Tailwind CSS v4 for storefront | Spec specifies new Vite project; v4 is the current version; no need to match staff dashboard. |
| 4 | 2026-11-10 | P33 | Customer token scope: same `scope` field or separate token type? | Add `scope: "customer"` to JWT payload | Cleanest isolation — staff tokens have no scope field, customer tokens have `scope: "customer"`. Both decoded by the same `jose.jwt.decode()` but different dependency functions check the scope. |
| 5 | 2026-11-10 | P34 | Vehicle catalog: query the `vehicles` table directly or use `v_vehicle_catalog` view? | Use view `v_vehicle_catalog` | Spec section 6.4 defines the view with joins for avg_rating and review_count. API reads from the view, writes go to the table. |
| 6 | 2026-11-12 | P36 | Bank account auto-creation: on signup or on first visit to bank page? | Auto-create on signup | Simpler UX — every customer always has a bank account and opening balance. No "setup" step needed. |
| 7 | 2026-11-12 | P37 | Reservation deposit: percentage from spec (`RESERVATION_DEPOSIT_PERCENT=10`) or let customer choose? | Fixed 10% from config | Spec section 9.1 is explicit: "10 % of `vehicles.price`". No customer choice. |
| 8 | 2026-11-12 | P37 | Lock order for reservation: vehicle → reservation → bank_account or different? | vehicle → reservation → bank_account | Per Article XIII of the constitution. All transactional routes follow this order. |
| 9 | 2026-11-14 | P38 | StockMovement.reference_id type: Integer or String? | Integer | Existing model uses `Integer` column. Reference IDs are reservation_id, sale_id, etc. |
| 10 | 2026-11-14 | P39 | Test drive expiry: cron job or checked on API access? | Checked on API access (expire_stale function) | No background worker needed; expiry is checked when test drives are listed or when a specific endpoint is called. |
| 11 | 2026-11-15 | P40 | Enquiry access: role-based or per-user flag? | Per-user `handles_enquiries` boolean on User model | Spec section 9.5 specifies this explicitly: "users.handles_enquiries = TRUE". Seed sets it for sarah and rita. |
| 12 | 2026-11-16 | P41 | Restock notification: email + in-app or in-app only? | Both email (if provider configured) + in-app notification | Spec section 9.6 says "notify every requester". Email via email_outbox, suppressed for @example.com domains. |
| 13 | 2026-11-16 | P42 | Review verified badge: how to determine? | Check if customer has a completed Sale for that vehicle | "Verified Buyer" badge appears when a Sale record exists for that customer + vehicle combination. |
| 14 | 2026-11-17 | P43 | Trade-in photo upload: Cloudinary direct or server-side? | Cloudinary direct (unsigned preset) | Spec section 9.7 and Manual Tasks section 17.1b. Keeps backend simple; frontend validates host. |
| 15 | 2026-11-17 | P44 | Service booking fee: from service_types.booking_fee or calculated? | From `service_types.booking_fee` | Spec section 9.8 defines booking_fee per service type. No calculation needed. |
| 16 | 2026-11-18 | P45 | Email provider: implement all three (Brevo, SendGrid, none) or just Brevo + none? | All three: Brevo, SendGrid, none | Spec section 10 defines the provider pattern. `none` logs only. Easy to add SendGrid alongside Brevo. |
| 17 | 2026-11-18 | P46 | Staff dashboard sidebar: where to add storefront management links? | Add Reservations and Staff nav items to sidebar | Staff need to see customer reservations, trade-ins, reviews, and service bookings from the dashboard. |
| 18 | 2026-11-20 | P47 | Ownership test responses: 403 Forbidden or 404 Not Found? | 404 Not Found | Spec section P47 explicitly says "404 not 403" — don't reveal that the resource exists to unauthorized users. |
| 19 | 2026-11-21 | Post-P48 | Increase showroom from 16 to 22 cars? | Yes — add 6 new vehicles (Fortuner, 488 GTB, C200, M4, 918, Swift) | Team decision: more variety (Coupe, Convertible, Diesel, Hybrid, budget). Photos added manually by teammates; `fetch_vehicle_images.py` skips them via `MANUAL_PHOTO_CARS` list. Colours may be changed later to match photos. |
| 20 | 2026-11-21 | Post-P48 | Should vehicle photos be loaded automatically from vehicle_images.json during seed? | No — photos added manually via staff portal vehicle form | Automatic photo matching mixed up different cars. `storefront_seed.py` no longer loads vehicle_images.json by default; opt-in with `--with-images` flag. `fetch_vehicle_images.py` is not called automatically anywhere. |
| 21 | 2026-11-21 | Post-P48 | Staff portal clarity: "Total Vehicles" KPI ambiguous (listings vs units) and vehicles page missing proper pagination | Disambiguate KPIs, add server-side paginated vehicle list | Dashboard: "Vehicle Listings" (count of rows = 22) + new "Units in Stock" card (sum of stock_quantity = 57). Backend `GET /api/v1/dashboard/stats` returns `units_in_stock`. `GET /api/v1/vehicles/` now returns `{items, total, skip, limit}` instead of a bare array. Vehicles page shows "Showing 1–10 of 22 vehicles", page-size selector (10/25/50), numbered page buttons, Prev/Next. Stock column kept. |
| 22 | 2026-11-21 | Post-P48 | All authenticated POST requests fail on live storefront + UX polish (bank card, notifications, compare/EMI/back buttons) | Fix trailing-slash 307 redirects, add bank card flip, unify notification count, fix compare/EMI/detail pages, add BackButton | **Root cause:** `@router.post("/")` on 5 store routes caused FastAPI 307 redirects that dropped the Authorization header in CORS cross-origin context → 401. Fixed to `@router.post("")` in reviews, enquiries, test_drives, trade_ins, restock. **Bank card:** 3D flip animation showing demo CVV "123" and "Use your login password" on back; eye toggle for full account number; new `GET /store/bank/sensitive` endpoint (owner-only). **Notifications:** New `NotificationContext` provides single `{unreadCount, refreshUnread}` consumed by Navbar + OverviewPage. **Compare:** Remove/Clear buttons now sync localStorage + URL; shows friendly empty state. **EMI:** Searchable vehicle dropdown from API + custom price option; supports `?vehicle=ID`. **Car detail:** Removed sticky overlap; added wishlist toggle; EMI link with vehicle ID. **BackButton:** Reusable component in both apps (navigate(-1) with fallback). 12 new backend tests (111 total). |
| 23 | 2026-11-21 | Post-P48 | Vehicle images: main image not shown first on storefront, last additional image lost, edit form doesn't load existing images | Add `PUT /vehicles/{id}/images/bulk` for atomic image replacement, include `images[]` in `VehicleResponse`, rewrite staff form image section, prepend `main_image_url` in storefront gallery | **Root causes:** (a) `CarDetailPage` passed `vehicle.images` (from `vehicle_images` table) to `ImageGallery` without prepending `main_image_url` — whatever had `sort_order=0` appeared first, not necessarily the main image. (b) Last image lost: mutation `onSuccess` called `navigate()` before the image POST loop finished (race condition). (c) Edit form showed "0/8" because `VehicleResponse` schema had no `images` field — `GET /vehicles/{id}` returned no images to populate the form. **Fixes:** Backend: added `VehicleImageResponse` and `BulkImageRequest` schemas with URL/limit/duplicate validation; added `images: List[VehicleImageResponse]` to `VehicleResponse`; new `PUT /vehicles/{id}/images/bulk` endpoint that atomically sets `main_image_url` + replaces all `vehicle_images` rows in one transaction. Staff form: complete rewrite of image section — loads existing images on edit, thumbnail previews, inline URL edit, delete with confirm, move up/down reorder, "Make main" swap, auto-adds pending URL on save, URL validation, max 8, uses bulk endpoint (no race). Storefront: `CarDetailPage` now prepends `main_image_url` as first gallery entry, deduplicating against `images[]`. Compare page confirmed correct (uses `main_image_url` for card). 17 new backend tests (128 total). |


| 24 | 2026-11-22 | A. Staff navigation | Why did staff pages lose navigation or crash on service creation? | Mount every staff page under one authenticated layout. Use the shared BackButton on detail and form views and place a route-scoped ErrorBoundary inside the layout. Service jobs use a dedicated options endpoint. | Navigation had to be mounted by each page. Enquiry pages passed header props the wrapper ignored. The service form called `.map()` on the new vehicle pagination envelope and fetched technicians from a manager-only endpoint. The new options endpoint serves vehicle, customer, and technician summaries to the service roles. |
| 25 | 2026-11-22 | B. Vehicles | What should Reserved mean for a multi-unit listing? | Owner selected any unexpired active reservation plus a Reserved: N badge. Apply word-based search, status filters, and stable sorting before pagination. | The frontend sent search as the make filter. Reserved previously looked only at vehicles.status. PostgreSQL's fn_sync_vehicle_status makes stock_quantity > 0 Available, zero stock with an active hold Reserved, and other zero stock Sold when stock changes. The listing reads the hold count separately and keeps the existing trigger. The default staff page size remains 10. Stock edits preserve zero, completed sales clear the last converted hold, and migration 0005 resynchronizes stale stored statuses through the existing trigger. |
| 26 | 2026-11-22 | C. Reservation expiry | How do overdue reservations close and refund? | Run a startup and three-minute sweep and commit lazy expiry before staff/store list, detail, and storefront creation. Lock vehicle, reservation, then bank account. Use shared close and refund logic. | Staff reads did not sweep. The worker waited 10 minutes before its first pass and acquired reservation locks before vehicle locks. The frontend treated elapsed deadlines as Expiring today. Each expiry updates the status, stock, 90% refund, both ledgers, and customer notification together. Rechecking status under a lock prevents repeated refunds. |
| 27 | 2026-11-22 | D. Customers | Can staff-created and legacy walk-in customers sign in? | Share account and demo bank provisioning with storefront signup, validate matching passwords, and let staff set a new password. Deactivation is manager-only. | Staff creation originally inserted only customers. Existing walk-ins lacked storefront credentials and bank rows. There was no customer lifecycle endpoint. Delete is restricted when sales, reservation, bank, or service history exists. Deactivation retains history and rejects storefront login and token use. |
| 28 | 2026-11-22 | E. Trade-ins | How should staff inspect submission photos and offers? | Enlarge the detail dialog and add a photo lightbox with keyboard navigation, zoom, and open in new tab. Show offer amount, status, and deadline. | Staff detail displayed thumbnail images without interactions, and the offer deadline from the API was absent from the dialog. |
| 29 | 2026-11-22 | F. Reviews | How should staff read a full review? | Make rows open a detail dialog with the complete review and Hide/Show actions. | The API already supplied the full review and moderation data, but the frontend only rendered a truncated list with isolated visibility actions. |
| 30 | 2026-11-22 | G. Enquiries | Who can view storefront enquiries and why did the inbox look empty? | Managers can see every enquiry. Sales executives and receptionists with Handles enquiries and module access can see all enquiries, including unassigned ones. | The frontend omitted /api/v1 and swallowed request failures as an empty list. The default backend query never excluded unassigned items. View-only access can read threads. Full access can assign, update, and reply. |
| 31 | 2026-11-22 | H. Email log | How should absent delivery configuration be recorded? | Record Skipped with Email provider not configured when the provider, API key, or sender is missing. Save genuine provider failures and support manager retries. | The previous code treated missing provider credentials as Failed and provider=none as Suppressed. The existing error_message column can store reasons, but the database status constraint excluded Skipped. In-app notifications use a separate row from the outbox. |
| 32 | 2026-11-22 | I. Staff and technicians | How should managers control staff access and maintain profiles? | Owner chose role presets as the access ceiling. Store module overrides, use a manager-only enquiry switch, and require temporary password changes. Add staff activity and technician profile details. | The switch targeted a URL the backend did not register. The staff view lacked complete add, edit, and detail flows, and the existing soft-delete endpoint did not protect manager accounts. Server dependencies enforce role and module access. Reset and deactivation revoke existing staff tokens. Work days, hours, and hourly rate are profile fields. Storefront booking retains the existing slot and booking-fee rules. |
| 33 | 2026-11-22 | J. Verification | How should the changes be tested and deployed? | Verify with SQLite regression tests, a separate local PostgreSQL cluster, and local frontend builds. The owner applies Alembic revision 0005_staff_portal to Neon. | A clean PostgreSQL upgrade exposed a pre-existing 0003 migration problem. Its status check lookup matched lead_status too. Narrowing it to the status column fixes fresh installs, while databases already at 0004 proceed with 0005. The full suite passed 144 tests. Chrome verified all nine reported staff pages, database-backed service job creation, the Reserved badge, review moderation, trade-in photo controls, and recovery from a render failure. |
| 34 | 2026-11-22 | Email delivery | How can a manager diagnose Railway's Brevo 401? | Normalize provider settings when loaded and send a test through the regular outbox and configured provider. Return the upstream status and body to the manager. Record full redacted HTTP failures for every send. | The original header carried the raw environment value. Checking credentials on another machine cannot establish what Railway supplied. The deployed manager test exercises the backend's own credential and sender. A provider 401 leaves the staff session signed in. |

---

## Constitution Articles Referenced

| Article | Summary | Where Applied |
|---|---|---|
| XI | All money as Decimal/NUMERIC, never float | All price, balance, amount, fee fields |
| XIII | Lock order: vehicle → reservation → bank_account | reserve, cancel, expire, complete-sale routes |
| XV | customer_id always from token, never from request body | All `/store/` endpoints |
| XVI | Password hashing via `app.core.security` (bcrypt) | Customer signup, login, seed scripts |
| XVII | All colors in Tailwind tokens only | Storefront uses custom CSS variables mapped to Tailwind |
| XVIII | Show "Demo project — no real money" note near payment | Bank page, reservation payment, service booking payment |
| XIX | Ambiguity rule — ask owner, never guess | All decisions above were reviewed |
## Redesign decisions of November 23, 2026

- A listing may have several individual units. Purchase can proceed with an unknown VIN. Handover requires an authorized staff member to verify a unique 17-character VIN on the car and record their identity and the verification time. Historical listing VINs stay on listings.
- The demo wallet pays the current price less the verified reservation deposit. Direct self-service earns zero individual commission. A handover records one garage car. Historical sales retain their original garage and commission records.
- A manager approves a pre-pickup cancellation. The wallet refund is 20% of cash and wallet payments, including any verified deposit. Lender funding and trade-in value are excluded. When the showroom has the trade-in, the customer agrees to its return and the manager confirms the physical return before either vehicle is released.
- One salesperson can own the deal before payment, with a recorded sale-related conversation, completed test drive, or walk-in appointment. The existing 2.5% commission applies to the sale price after discount and becomes payable once at verified pickup.
- Accepting a trade-in offer creates an unpublished draft. The customer approves the inspection terms before staff record physical intake. If the customer buys a showroom car, staff may publish the acquired vehicle after pickup. If the customer buys no car, a manager must first record the separate acquisition payment in full. Publication requires reviewed photos and description, preparation cost and a separate retail price.
- When the inspected value exceeds the purchase balance, the customer and manager must agree to the exact excess and its separate settlement before purchase. The manager or authorized handover staff record the external payment reference at pickup. Standalone and excess payments are recorded outside the simulated wallet.
- Workshop jobs and customer bookings share technician and progress. The workshop estimate and final cost are displayed separately from the booking fee and wallet refund on the customer's service receipt. A garage car with purchase or service history remains available for historical lookup.

## Connected deals, custody and staff routing

A vehicle-specific enquiry, drive or targeted trade opens a numbered deal. A deposit and purchase reuse its number. A later purchase of another unit has its own deal. Customers and authorized staff can attach an earlier general enquiry to a chosen active deal for the same customer. Historical activity is linked on reliable evidence. Ambiguous earlier activity remains separately labelled. Both portals use the same deal record, with customer ownership checks and staff module permissions. Appointment and trade milestones retain their dates from migration 0015 onward.

The storefront uses a ten-minute signed reservation quote. It covers the customer, listing, duration, price, deposit, cancellation refund and exact hold deadline. Existing API clients can continue to reserve using their previous contract. The browser presents a fresh quote when the terms expire or change.

Physical intake creates a private stock unit without a public listing. Its staff verifier records the title or ownership reference, matching VIN, odometer, condition check and approved terms version. Publication assigns the same unit to a priced listing after the financial settlement rules allow resale. Historic intake retains its original custody timestamps. Staff can verify older unpublished cars before resale.

Today routes unclaimed work to active staff with full access to the relevant module, using the record number to select a duty owner from the eligible role. A manager handles cancellation approval. Existing individual assignments take precedence where that person can perform the action. Queue routing alone earns no commission.

Customer notification and outbox records are written with the business event. Email rendering and delivery run in the worker transaction, including on retry.

## November 24 — database testing and revision 0006

Backend tests require an explicitly supplied process variable `TEST_DATABASE_URL`. The only accepted destinations are PostgreSQL on `localhost` and `127.0.0.1`. The guard pins the connection to IPv4 loopback, rejects hosted-provider markers and routing overrides, and disables dotenv during pytest and its migration subprocesses. The local role needs permission to create disposable databases. Pytest migrates and resets a generated child database and removes it at exit. Collection no longer creates or drops tables.

Revision `0006_units_and_deals` now installs physical units, purchases, receipt links, sales assistance, trade acquisition and a nullable `enquiries.category`. Existing enquiries retain their original values. The repository specifies no category vocabulary. Revisions 0007–0010 remain in the chain for older installations. They recognize the consolidated installation using its deals-table comment. Revision 0016 supplies the category for installations already past 0006. It also allows the existing General specialty used for newly created, initially unbookable technicians. Service-booking refunds use the established Refund ledger type and retain their booking foreign key. Workshop, email and later deal-history changes retain their original revisions.

On the transition from 0005, 0006 locks and checks each of the four known table names, then replaces empty remnants inside the migration transaction. A populated stray, incompatible existing purchase column, or surviving dependency prevents the upgrade. Downgrade refuses to discard populated purchase tables, including generated inventory rows, or populated purchase columns. Historical backfill reads existing business rows and inserts into the new tables only. A failed check rolls the transaction back. Review deployment separately from the local rehearsal.

For a catalog snapshot, run `backend/venv/Scripts/python.exe scripts/db_check.py "<PostgreSQL connection string>"`. It reports non-system tables and row counts, views (including materialized views), non-internal triggers and Alembic versions in one read-only, repeatable-read transaction. The connection string comes from the command argument. The output omits it.

## November 26 — verification decisions (Claude session)

- The owner confirmed the redesign workflow is final. Assisted-deal commission at handover, the manager-approved 20% pre-pickup refund, shared deals, units, trade acquisitions, Today and the outbox are by design.
- Downgrading 0016 while technicians have the General specialty keeps those rows. The 0015 constraint is re-added NOT VALID so it applies to new and changed rows, and it is validated in full when no General technician remains. Chosen over refusing the downgrade (blocks rollback) or rewriting specialties (silently changes data).
- `scripts/db_check.py` accepts the connection string from `DB_CHECK_URL` so a production URL does not have to be typed on the command line.
- Enquiry categories are Vehicle/Price, Finance, Service and General. Sales executives see Vehicle/Price and Finance, receptionists Service and General, managers everything; the Handles enquiries flag and module access still apply on top. A thread assigned to a person is always visible to that person.
- The category column stays free text without a database check, because older installations may hold other values (covered by a migration test). The API accepts only the four values. A missing or unknown category counts as Vehicle/Price when the thread concerns a car or purchase and General otherwise.
- Threads outside a staff member's categories return 404, like other ownership checks (decision 18). Staff with full enquiry access may recategorise a misfiled thread.
- Linking a General enquiry to a deal makes it Vehicle/Price, because it is now about buying that car and the deal's salesperson must be able to read it.
- Colour contrast: blue is split into a text tone (`accent-blue`, #7399FF) and a fill tone for white text (`accent-blue-strong`, #285BCF; hover #214BA9). No single blue reaches 4.5:1 both as text on dark panels and behind white text. Staff `status.sold` is lightened to #A78BFA for badge text.
- The storefront Home page has no Back button because it is the root of the site; every other page has one.

## November 27 — release

- The owner applied revisions 0006–0016 to Neon production on 2026-11-27 using docs/ROLLOUT.md (test branch first, migration before code push). Checks passed with no rows lost; deals 7, inventory_units 65, trade_acquisitions 1. `main` at 2452221 is live on Railway and both Vercel projects.
- The exposed Neon password and Brevo API key were rotated before release. Backups are kept as Neon branches `backup-before-reconcile` and `pre-redesign-20261127`.
- The next phase is a UI/UX overhaul of both portals with no workflow, API or schema changes. It starts with three known issues: API timestamps shown 5 hours off in UTC+5 (naive UTC parsed as local), a doubled back link on the deal page, and reservation cards that show "Vehicle #N" without name or image.

## November 28 — UI overhaul decisions (owner answers to UI_SPEC D1–D6)

- **D1 tokens:** one source of truth in `packages/` (`ui-tokens/tokens.json`, `ui-tokens/base.css`, `ui-kit/`). `node packages/sync.mjs` writes committed copies into `frontend/` and `storefront/`; `node packages/sync.mjs --check` fails when a copy drifts or a stale copy remains. Apps never import from outside their own folder, so each Vercel project builds standalone. The kit, the central date util, the dev gallery and the Vitest time-zone runner are shared the same way.
- **D2 motion:** CSS plus small hooks; no Framer Motion.
- **D3 dependencies:** `@fontsource/playfair-display`, `@fontsource-variable/inter` and `vitest` in both apps. The staff portal's Google Fonts CDN link was removed. Nothing else without asking.
- **D4 About stats:** live counts only where an existing public endpoint already provides them; otherwise remove the stats. No API change. (Applies in Phase 7.)
- **D5 photos:** local-only test photos in the gitignored `local-assets/`; never anything from the reference screenshots; never commit photos.
- **D6 fonts:** Playfair Display for headings, Inter for body.
- **R1 time zone:** `apiDate.js` handles naive UTC, explicit offsets and DB-default naive values (`sourceZone`), tested under TZ=Asia/Karachi and TZ=UTC. It is not wired into pages until the owner reports Neon's `SHOW timezone`.
- New token names are namespaced where Tailwind already has a meaning (`rounded-ae`, `shadow-ae-card`, `ease-ae-out`); colour tokens use the spec names (`bg-paper`, `text-ink-muted`, `bg-accent` …). Form underlines use `ink-muted`, never `line`.

## November 28 — storefront shell (UI overhaul Phase 2)

- Showroom details come from the project's existing demo placeholders only (`storefront/src/config/showroom.js`, also used by the Contact page). They keep their "(demo)" labels. No email address exists, so none is shown.
- Header: thin dark top bar (tablet and up) with Log in/Sign up or Demo wallet, Notifications (unread count), name and Log out; sticky main bar with Cars, Compare (count), Wishlist (count), Account/Log in on desktop, centred wordmark, outline "Book test drive" CTA (goes to Cars, where drives are booked per car) and the menu square. Mobile shows the wordmark and menu square; an amber dot on the square signals unread notifications.
- The full-screen menu holds every public page (numbered), all former account-dropdown links with counts, Log out, and the showroom details.
- The kit Dialog now wraps Tab/Shift+Tab inside itself (native modal dialogs let focus reach browser UI). Applies to the menu, Modal, Drawer and Lightbox.
- New navigations scroll to the top; Back/Forward keep the browser's scroll restoration (the Cars page relies on it). Page fade uses the Web Animations API on `<main>`, so pages are not remounted.
- The compare bar now renders a spacer the height of the bar, so page ends and the footer are never hidden behind it.
- Fonts: a small Vite plugin (`scripts/vite-preload-fonts.mjs`, shared from `packages/ui-kit/tooling`) preloads Playfair Display 400 Latin and Inter variable Latin in production builds of both apps.

## November 28 — colour theme G (Italian tricolour)

Owner chose theme G. Values live only in `packages/ui-tokens/tokens.json` and reach both apps through `node packages/sync.mjs`.

| Token | Value | Use |
|---|---|---|
| paper / surface | #FFFFFF | page and cards |
| ink | #1A1A1A | text, dark buttons |
| ink-muted | #5B6470 (kept) | secondary text, form underlines |
| line | #E6E6E6 | decorative hairlines only |
| accent / accent-hover | #B0101E / #8A0C18 (owner update; first #8C0916 / #6E0712) | bold flag red: primary buttons, links, menu square, active states |
| accent-on-dark | #F0626B (new) | red text, labels and hover text on night sections (accent itself is 2.0:1 on night) |
| stripe | #008C45 | Italian green: thin stripe on slanted buttons, monogram leg, progress bar, menu underline lead. Decorative only, never text |
| night / night-2 | #0B0B0D / #18181E | dark sections, footer tiles |
| night-muted | #A7B0BA (kept) | secondary text on night |
| focus | #1F6FEB (kept) | focus ring, distinct from accent |
| danger | #C62828 (was #B42318) | errors; brighter than accent and always paired with an alert icon |
| success / warning / info | #1E7B3C / #8A5A00 / #1F5FAD (kept) | status; success always paired with a check icon |

Measured contrast (WCAG): ink on white 17.4; ink-muted on white 6.0; accent text on white 7.2; white on accent 7.2 and on accent-hover 9.8; white on night 19.7; night-muted on night 9.0 and on night-2 8.1; accent-on-dark on night 6.2 and on night-2 5.6; danger 5.6, success 5.3, warning 5.9, info 6.4 on white; badge text on its own 10% tint 4.6–6.0; focus ring 4.6 on white and 4.2 on night. No value needed adjusting.

Below 3:1, accepted because they are not text or component boundaries: the slanted button's green band never touches the red (a real white band sits between them: green/white 4.3, white/red 7.2); the focus ring next to a red button measures 1.5 but sits 3px outside the button, so it is drawn against the page (4.6 on white, 4.2 on night). Accent as text on night is 2.75, so dark sections use accent-on-dark. Green on night measures 4.5 but is still never used for text.

Rules: errors always show an alert icon plus text (fields, badges, stage tracker); success shows a check icon; red and green are never the only signal. Dark-section labels use accent-on-dark or white (footer headings, top-bar notification count).

- **Slanted button flag edge:** only the slanted button carries a three-band Italian-flag edge drawn by one gradient on its skewed ::before: green #008C45 (4px), opaque white (2px), then the red body. Hover widens the green band to 7px, darkens the red to accent-hover and nudges the arrow 4px (registered CSS properties make the gradient transition). Disabled and loading keep the three bands, desaturated. Text is never skewed; the focus ring sits 3px outside. Rectangular buttons stay plain.
- **Open point:** with accent #B0101E, danger #C62828 is now close in colour (lightness ratio 1.27). Errors are never colour-only (alert icon plus text), so this is acceptable; a more orange-red danger (for example #C2410C, 5.2:1 on white) would separate them further if the owner wants.
- **Slanted button, owner reference (replaces the three-band flag edge above):** a red parallelogram leaning like "\" (skewX 30deg) with a separate thin green bar (8px) to its left and a 10px gap. At rest the green bar sits 12px lower than the red; on hover or keyboard focus it rises and the red drops 2px and darkens to accent-hover, so they line up. No white band and no arrow by default (`arrow` adds one). The shapes stay inside the button box, the text is never skewed, the focus ring surrounds the whole button, disabled/loading are desaturated without movement, and reduced motion removes the transition. Green and red never touch, so their contrast is not an issue. Rectangular buttons stay plain.

## November 28 — logo

- Source: the owner-supplied `docs/logo/autoedge-shield-final.svg` (the brief named it autoedge-shield-logo.svg; this is the only file in docs/logo). It replaces the earlier hand-drawn AE monogram and wordmark everywhere; those components are removed.
- `Logo` / `LogoMark` in packages/ui-kit inline the supplied SVG unchanged (paths, viewBox, outlined Cinzel A and E); colours come from tokens (stripe, accent, new `logo-silver` #868D95 and `logo-ink` #111418). Clip-path ids are prefixed per instance with React useId, so header, menu and footer can render it together (verified: all ids unique and resolving).
- Variants: `mark` (shield) and `lockup` (shield + "AUTOEDGE" in Cinzel 600 at .3em + "CAR SHOWROOM" in Cinzel 400 at .34em); sizes xs 20, sm 32, md 48, lg 64, xl 120 px. Wordmark ink on light, white on night. Playfair Display stays for page headings.
- Used in: header (lockup, md centred on desktop, sm on mobile), overlay menu, footer (lg, dark), route loader (`LogoLoader`, pulsing shield, static with reduced motion), /__ui gallery.
- New dependency (approved): `@fontsource/cinzel`, latin 400 and 600 only. The storefront preloads Cinzel 600; the staff portal preloads only Inter until its restyle (Phase 9) to avoid unused preloads.
- Favicons (packages/ui-kit/brand, copied byte for byte into each app's public/ by packages/sync.mjs): `favicon.svg` for 16-32 px drops the hatching and the AE (illegible at 16 px, borderline at 32 px), thickens the outline (#6F767E, slightly darker so it holds on white tabs) and keeps the diagonal flag; `favicon-large.svg` is the full logo for 64 px and up; `favicon-32.png` fallback; `apple-touch-icon.png` 180 px (full logo on white); `og-image.png` 1200x630 placeholder (storefront only; og:image uses a relative URL until the live domain is set).

## November 28 — Phase 3 (theme G finish, tricolour button, Home)

- **Button style:** the Phase 3 brief (skewX(-12deg) container, green 4px / white 2px / red body edge, hover widens green to 7px) replaces the earlier split reference as the default `SlantButton`. The split style is kept as `variant="split"` in case the owner prefers it; switching back is a one-line default change.
- **Legacy storefront blue removed:** old `accent-blue*` aliases are remapped to theme G (text alias #F5828A so it still passes 4.5 on its own 20% tint; #F0626B measured 4.26 there). Blue remains only in the focus ring.
- **Hero arrows** sit in the bottom control row on desktop instead of at the sides, because side arrows overlapped long headlines at 1024–1280px.
- **Image sizing:** the code has no Cloudinary transformation helper; Home uses the stored URLs as they are. A sizing helper can be added in a later phase if wanted.
- **Body-type counts** are shown only when the loaded list covers the whole catalogue (no extra endpoint, D4).
- **Danger vs accent:** still close (lightness ratio 1.27); errors always carry an icon. Open for the owner.
- **Measured contrast (Phase 3):** accent-on-dark #F0626B 6.24 on night, 5.61 on night-2, 5.07 on bg-elevated; white on accent 7.15, on accent-hover 9.78; bank card text 9.78 / 17.41; scheduled status 12.0; logo silver 3.36 on white and 5.86 on night (graphic, not text); logo tagline 6.0 on paper and 8.95 on night; hero text over the scrim at least 7:1 (scrim must be at least 62% night; 55% measured 4.35 and was rejected); white 85% on red 5.44; night-muted on night-2 8.05; white on tile scrim 7.56. Contrast audit of Home's non-photo sections, header and footer: 0 failures.

## November 28 — button correction (before Phase 4)

- **Owner chose the SPLIT style as the default primary button, overriding the Phase 3 brief.** `SlantButton` `variant="primary"` (alias `"split"`) now renders the split style everywhere it is used as primary (hero, hero fallback, car card "View", floating scroll-to-top, gallery). The three-band flag-edge button stays available as the optional `variant="tricolour"`. Outline, ghost, onDark, white and icon variants are unchanged.
- Split keeps the owner's original details: no arrow by default (`arrow` adds one), green bar drops 12px at rest.
- New: icon-only split (44px red body plus green bar) for the floating scroll-to-top; its rectangular box shadow was replaced by a drop shadow that follows the shapes.
- Owner follow-up (asked with options): **the header "Browse cars" button is also split** (primary). In the header only, the green drop is 8px and the bottom margin removed, so the red body is centred and the green bar ends at the header edge. The footer "Scroll to the top", menu and CTA-band buttons keep the outline/onDark/white variants. Forms use the rectangular `Button`, not `SlantButton`.

## November 28 — Phase 4 (Cars list)

- **Filters are the existing ones only.** The brief listed transmission ("whatever exists"); the catalog API has no transmission filter, so it was not added (backend unchanged). Transmission is shown on each card as a spec.
- **Desktop filter layout:** the five most used controls (search, make, body type, fuel, sort) sit in the sticky row; condition, year range, price range and in-stock sit under "More filters" (it opens automatically when one of them is active). This keeps the sticky bar to one row. The old page also hid its filters behind a toggle.
- **Mobile drawer uses Apply:** edits in the drawer are a draft until Apply; closing discards them. Desktop changes still apply immediately, as before.
- **"Clear filters" also resets sort to newest**, exactly as the old "Reset all filters" did.
- **Back button replaced by a breadcrumb** (Home › Cars) in the new title band; browser Back still works and keeps the scroll position as before.
- **The card keeps every old action:** wishlist heart, compare toggle (max 3), "Buy now" (to checkout), "Request this car" / "Log in to request", "Requested · N people waiting". The rating is shown as one star plus the value and review count, because the old amber stars measure 2.15:1 on white (below the 3:1 needed for graphics); the new star uses the warning token (#8A5A00, 5.9:1).
- **Page change scroll:** the page scrolls so the filter bar sits under the header and focus moves to the results (before, the page did not move).
- **Shell bug fixed:** the route effect scrolled to the top on the first filter change after a fresh load (POP to REPLACE). It now reacts only to path or hash changes.
- **Image helper:** `cloudImage` only touches Cloudinary image URLs and never stacks a second transformation; the local test photos (127.0.0.1:8099) are unchanged and get no srcset.
- **Measured contrast (new pairings):** chip text ink on white 17.4; "Clear filters" / "Buy now" accent on white 7.15; filter labels and breadcrumb ink-muted on white 6.0; active page number and count badges white on accent 7.15; rating star warning on white 5.9 (graphic); error icon danger on white 5.6; underline field rule ink-muted 6.0 (at least 3:1 for the boundary). Automated audit of `/cars`: 0 failures apart from the known false positive (white text on the split button's red pseudo-element, really 7.15).

## November 28 — Phase 4 fixes

- **Photo placeholder is permanent, not a loading state:** the night gradient + shield sit under every car photo (kit `CarImage`), so slow, missing or broken photos never leave a white box; a failed photo is removed and the placeholder remains. No retry or error text on cards (a car photo is decorative next to the car name).
- **Filter bar opaque:** the translucent/blurred bar let red buttons show through while scrolling; it is now solid paper white.
- **Throttling method:** the dev-server JavaScript is too large for a 40 KB/s network profile, so slow photos were tested by holding the photo requests (DevTools Fetch interception) instead.

## November 28 — Phase 5 (Car detail)

- **Stacked sections, not tabs.** Overview, Specifications, Finance, Reviews and Similar cars are all on the page with an "On this page" jump row. Reasons: everything stays visible to search and to Ctrl+F, the reviews link from the panel and other deep links (#finance, #reviews) work without tab state, the EMI block is not hidden behind a click, and the scroll reveal gives the page rhythm. Overview and Specifications sit in the left column so the sticky panel accompanies them.
- **Main action:** "Reserve this car" (in stock) and "Request this car" (out of stock) are the split primary, as the old page made them its filled buttons; "Buy now" becomes an outline button next to test drive and enquiry. Only one red action in the panel.
- **Wishlist and Compare** are outline buttons with aria-pressed (brief: the rest are outline).
- **Back to results:** no new parameter; the Cars page now keeps only one saved list position (`catalog-scroll:<query>`, existing key) and the detail page links to `/cars<query>`; the list restores its scroll as before. Without a saved list the link reads "All cars".
- **Similar cars:** no endpoint exists, so the page reuses the catalog query (`body_type`, else `make`, newest first, 8 items) and shows up to 4 others. Hidden when none.
- **No reserved/sold state or features** exist in the public API, so none are shown. Out of stock keeps its meaning ("Out of stock", "N people waiting", "Request this car").
- **Dates:** the page shows review dates; they still use `formatDate(review.created_at)` exactly as before (apiDate.js not wired, Neon timezone check pending).
- **Error state now has Try again** (the old page only showed a message); not found keeps "Browse all cars".
- **Mobile bar spacing:** the bar pads the page bottom (body padding) instead of a spacer above the footer, so the footer's end is never covered.
- **Legacy modals (Phase 6 note):** the checkout, test-drive and enquiry modals (`ModalOverlay`) close with their Close buttons and with Esc from a real keyboard event dispatched in the page; DevTools-simulated Esc reached them only intermittently in headless tests. Unchanged in this phase; moving them onto the kit Dialog in Phase 6 will settle it.
- **Measured contrast (new pairings):** h1 and key-spec values ink on white 17.4; labels, breadcrumb, credits and review text ink-muted on white 6.0; price ink 17.4; EMI amount accent on white 7.15; out-of-stock badge white on night 19.7 (over white, at least 15); photo counter white on night/75 over photos at least 12; gallery arrows white on accent 7.15; review avatar white on night 19.7; rating stars warning 5.9 (graphic); active thumbnail border accent 7.15 against white (non-text, at least 3:1). Automated audit of the detail page: 0 failures (split-button text over its red pseudo-element excluded as a known false positive, really 7.15).

## November 28 — Phase 5 fixes

- **Display price rule** (`formatDisplayPrice` in `storefront/src/utils/formatters.js`, Vitest): whole dollars when the cents are .00 ("$265,000"), otherwise two decimals ("$28,500.50", never rounded away as the old `formatPrice(x, false)` did). Used on car cards (Cars list, Home, similar cars), the Home hero strap, the detail headline, the mobile bar, the detail spec table, the compare table, the wishlist, filter chips, service "From" prices and the EMI page car picker. Money flows keep `formatPrice` with two decimals: checkout and reservation deposits, wallet and transactions, receipts, purchases, service booking fees, trade-in values and EMI results.
- **"Colour"** in the UI: detail key specs and spec table, compare table, garage form label (data field names unchanged).
- **Thumbnail strip:** the dark strip under the thumbnails at 390 was the horizontal scrollbar of the strip (plus its bottom padding). The strip now hides the scrollbar (`.ae-no-scrollbar`) and stays scrollable by touch, wheel and keyboard focus.
