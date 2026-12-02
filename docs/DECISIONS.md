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
- A manager approves a pre-pickup cancellation. The wallet refund is 80% of cash and wallet payments, including any verified deposit; the showroom keeps a 20% cancellation fee (owner decision 2026-12-01; until then the refund was 20%). Lender funding and trade-in value are excluded. When the showroom has the trade-in, the customer agrees to its return and the manager confirms the physical return before either vehicle is released.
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

## November 28 — Phase 6 (forms, modals, auth)

- **Reserve modal "empty gap":** not a layout bug in spacing; the "Hold expires …" and cancellation-fee paragraphs had no colour class, inherited the light theme's ink (#1A1A1A) and sat on the old dark panel (#161821), about 1:1 contrast, so they were invisible. On the light panel they are readable (6.0:1).
- **Esc on the old modals:** `ModalOverlay` relied on a keydown handler on the dialog, which only fires when focus is inside it. The kit Dialog now listens on the window and closes the topmost dialog every time, wherever focus is. `ModalOverlay` (still used by the bank top-up and garage pages) is now a thin wrapper over the kit Dialog. Correction to the Phase 5 note: most of the "intermittent Esc" seen in headless tests was a test-harness artefact (the headless page was not always treated as focused, so no key reached it); the checks now enable DevTools focus emulation and Esc is verified on every dialog.
- **Esc during payment:** "Esc always closes" except while the reservation payment is processing, where the old modal also refused to close (closing mid-payment would hide the result).
- **Backdrop:** closes a clean form; ignored when the form has input (reserve password, enquiry text or changed subject, test-drive notes or a chosen slot) or while submitting. The test-drive success view keeps its old rule (backdrop ignored).
- **Review form:** the submit button is no longer disabled until the form is valid; pressing it shows the existing messages ("Please select a rating (1-5 stars).", "Review must be at least 10 characters.") on their fields. Before, those messages could never appear. Deleting a review now asks for confirmation (brief); the API call is the same.
- **Enquiry modal:** the first failing rule is shown on its field and focus moves there (same messages, same order).
- **Review success notice timer:** the old form started a new 4-second timer for every success message, so an older timer could clear a newer message (create, then edit within 4 s: "Review updated successfully!" vanished at once). One timer is now reset per message.
- **How keyboard behaviour was verified:** in this headless Chrome, DevTools key events stop reaching the page after a screenshot or a mobile-viewport change, and delivery was unreliable between runs on this machine. Real-key runs passed for the reserve modal (Tab trap, Esc, focus return) twice; every dialog (reserve, test drive, enquiry, finance enquiry, filter drawer, lightbox) was then verified with in-page key events that go through the same window Esc listener and Tab-wrap handler (26/26). Arrow keys on the hold period and the star rating are the browser's own native radio-group behaviour (checked: real radios sharing one name).
- **Compare bar:** light (paper) like the light storefront pages, not night; split "Compare now" (inactive until two cars), outline "Clear". It keeps `id="compare-bar"` so the car-detail mobile bar stays above it.
- **Auth:** shared `AuthLayout` (form left, night panel with the logo and one line right; single column below 1024px). The Back control works like the old BackButton. Password rules are listed from the existing `validatePassword` rule texts and tick off as they are met; the error shown on submit is still the first failing rule.
- **Toast:** the only toast-like element (service bookings cancel result) uses the kit Toast and still stays until dismissed (no auto-hide), as before.
- **Not changed (pre-existing):** a wrong password in the reserve modal returns HTTP 401 and the storefront API layer treats every 401 as an expired session, so the visitor is signed out to /login instead of seeing "Incorrect password. Please try again." Fixing it needs a decision on the API layer (for example, excluding the reservation call from the 401 handler, or the backend using another status for a wrong card PIN). Left for the owner.
- **Not added:** a file-upload field (no Phase 6 form has one; the trade-in photo uploader is an account page).
- **Measured contrast (new pairings):** modal title and body ink on white 17.4; labels, hints and muted text ink-muted on white 6.0; field underline ink-muted 6.0 (boundary at least 3:1); focus ring #1F6FEB 4.6 on white; error text danger on white 5.6 and on its 5% tint 5.2; success text on white 5.3; warning 5.9; info 6.4; alert text ink on each 5% tint at least 15; selected radio / date / slot white on ink 17.4; star rating warning 5.9 (graphic) and ink-muted outline 6.0; "Pay from" white on night 19.7 and night-muted on night 9.0; auth night panel white 19.7, night-muted 9.0; compare bar ink on white 17.4. Automated audits of the login and sign-up pages, the enquiry modal and the compare bar: 0 failures (split-button text over its red pseudo-element excluded as the known false positive).

## November 28 — Phase 6 fixes

- **401 on password confirmation (owner decision, option 1):** calls that send the account password as a card PIN or confirmation set `passwordCheck: true` (`storefront/src/api/sessionExpiry.js`): reservation (`POST /store/reservations`), purchase (`POST /store/purchases`), service-booking payment (`POST /store/service-bookings`) and password change (`POST /store/me/change-password`). A 401 from those is a wrong password: the form shows its message (reserve: "Incorrect password. Please try again.") and the customer stays signed in. Every other 401 from `/store/*` still signs out and redirects to /login?next=. Backend unchanged. Vitest: `sessionExpiry.test.js`. The bank top-up sends no password, so it keeps the normal handling.
- **Test-drive success date:** shown once as "Fri, Dec 4, 2026" (it read "Thu, Dec 3, 2026-12-03"). Only the display text changed; the booking still sends the same ISO date.
- **Dark band in the test-drive modal:** the modal body's horizontal scrollbar, drawn with the storefront's old global scrollbar colours (navy thumb, black track). The body overflowed because a `<fieldset>` defaults to `min-inline-size: min-content`, so the date fieldset grew to the full width of all 14 date buttons. The fieldsets (test drive, kit RadioGroup and StarRatingInput) now have `min-w-0`, and the global scrollbar is light (#EFEFEF track, #B3B8BF thumb).
- **Dialog bodies checked for old dark styles:** reserve, test drive, enquiry and the delete confirmation were scanned at runtime for dark backgrounds; the only ones left are intended (the night "Pay from" block, the selected date button in ink, the red radio dot). No legacy theme classes remain in any dialog component.

## November 28 — Phase 7 (other public pages)

- **Shared PageHeader:** the Cars page title band became `components/layout/PageHeader.jsx`; every public page uses it. The old per-page Back buttons are replaced by the breadcrumb (the 404 page keeps a Back control); browser Back still works.
- **Contact form:** the old page had no form. To meet "the enquiry form via the kit (same fields and API)" without a new endpoint, "Send us a message" opens the existing enquiry modal (same fields, rules and `POST /store/enquiries`); enquiries need an account, so logged-out visitors are sent to /login?next=/contact first (as every other enquiry button does).
- **Service booking:** the booking form is the account page /account/service-bookings/new (Phase 8). The service page CTA keeps "Create account" and "Browse cars" for visitors, adds "Log in to book" (login, then the booking page), and shows "Book a service" to logged-in customers. Login requirement unchanged.
- **About figures:** the old page showed hard-coded "22+ / 8 / 5"; they are now live counts from existing public endpoints (cars total, service types, technicians), hidden if a call fails (D4).
- **Compare with one car:** the old page showed the same empty state for 0 and 1 car (the compare call needs 2). It now says "Pick one more car to compare" when one is selected. Rows that differ are tagged "Differs" (text + tint).
- **EMI custom price:** the page had no validation messages; a custom price of 0 or less now shows "Enter a vehicle price above $0 to see the monthly payment." (icon + text). The maths and results are unchanged ($0.00 as before). "Ask about finance" keeps its existing behaviour (login when logged out; no action when logged in, existing TODO).
- **Dates:** none of the Phase 7 pages shows a date or time.
- **Measured contrast (new pairings):** page text ink on white 17.4; subtitles, labels and spec labels ink-muted 6.0; "Differs" tag white on accent 7.15; differing row tint #FDF7F7 with ink 16.8 and ink-muted 5.8; EMI summary white on night 19.7 and night-muted 9.0; legend text ink 17.4 (bar colours are decorative, amounts are in the legend); range sliders accent 7.15 (boundary at least 3:1); service and trade-in night cards white 19.7 / night-muted 9.0; step numbers accent 7.15 (decorative, step text also in the heading); map placeholder night-muted on night 9.0 and accent-on-dark 6.24. Automated audits of compare, EMI, service, trade-in, about, contact and 404: 0 failures (split-button text excluded as the known false positive).

## November 28 — Phase 7 fixes

- **Dialog footer rule (kit Modal, every dialog):** footers list Cancel first and the primary last. Phones: both buttons full width, stacked, primary on top. From 640px: two equal columns side by side, primary on the right. Labels stay on one line (tighter split-button padding in footers).
- **Compare columns:** table-fixed with equal car columns, so photos, names (two lines reserved), prices and rows line up; on phones each car column is exactly the width beside the 7rem label column and snaps into place, so the sticky labels never cover a car. The stock row reads "Units in stock". On phones the "Differs" tag sits under the label.
- **Service minutes:** the API field is `duration_minutes` (the old page read `estimated_minutes`, which does not exist, so it showed "~ minutes"). The row is hidden when the value is missing.
- **Service CTA band:** the text column narrows from 1024px and the buttons stay on one row; below that they wrap left-aligned with equal gaps.
- **Contact:** the logged-out button reads "Log in to message" (fits one line at 390).
- **EMI "Ask about finance" when logged in:** checked on `main`; it does nothing there either (same handler with the `// TODO: prefilled enquiry in P40` comment). Not changed.

## November 28 — Phase 8 (account area)

- **Light account area (owner direction):** paper background, ink text, line borders, red accent. Done by pointing the legacy colour names at the light palette (one place, `storefront/src/index.css`), then restyling the shared pieces and the pages the brief names. Status colours were darkened for white after the contrast audit (green text on its 20% tint measured 4.03:1): available #17652F, reserved #7A4F00, sold #6D28D9, cancelled #A61B1B, scheduled #475569 — 7.1–7.6:1 on white, 5.1–5.6:1 on their 20% tint.
- **Mobile account navigation:** a horizontal tab strip (simpler than a Menu button, every link one tap away), sticky under the header below 1024px; the sidebar from 1024px.
- **Account dates:** all account date display goes through `utils/accountDates.js` (see the timezone entry below).
- **Car names on account cards:** `VehicleSummary` uses the car the API embedded, else `GET /public/vehicles/:id` (existing endpoint) through TanStack Query (cached 5 minutes, one request per car shared by all cards), skeleton while loading, "Vehicle #N" only if the car cannot be loaded. Used on reservations, test drives, reviews and the trade-in target line.
- **Status badges:** every status shows an icon and its text (clock = waiting, info, check = done, alert = problem, × = closed, star = converted/offer).
- **Load errors:** list pages show a kit error Alert (icon + text) with Retry calling the same fetch. Enquiries and notifications used to swallow load errors silently; they now show the Alert (same calls).
- **Deal page:** one Back link ("Back to deals"; the extra "All deals" link removed). Next step in an info Alert, deal links as buttons (first primary), history as a timeline.
- **Top-up:** kit Modal; the amount rule message ("Amount must be between $100.00 and $50,000.00") sits on the field, other errors (rate limit, server) in an Alert; quick amounts are toggle buttons; backdrop click does not close once an amount is typed. Same rules and call.
- **Garage:** add/edit in the kit Modal (two-column fields; the year message on the year field, the others in an Alert); delete keeps the confirmation dialog. Label "Colour".
- **Service booking:** a 5-segment stepper with "Step n of 5 · name" (text, not colour alone); garage cars as cards with CarImage (garage cars carry no photo, so the AutoEdge mark shows); the password and the empty-password message sit on the field, other payment errors in an Alert with the top-up link for insufficient funds. Wrong password stays signed in (Phase 6 fix).
- **Trade-in photos:** `ImageUploader`'s upload code, limits and messages are unchanged; new markup only: counter "N of 8 photos", a drop zone (dropped files go through the same `handleFileSelect`), thumbnails with an always-visible 44px Remove, errors and the "N more photos required" note as Alerts. The type error is general ("Only JPG, PNG, and WebP images are accepted."); the size error names the file — both as before.
- **Profile:** a wrong current password (401) shows "Current password is incorrect" on the Current password field and the customer stays signed in; mismatch on the Confirm field.
- **Notifications:** kit icons replace emoji; unread = "Unread" text label + dot.
- **Not converted (light palette only):** purchases, purchase checkout, receipts, enquiry thread, test-drive/reservation card interiors keep their markup on the new light colours. No kit component was added.
- **Small accessibility fixes found while testing:** the account navigation is labelled "Account sections" (the footer already has an "Account" link group); garage card Edit/Remove buttons and the wishlist Remove button are 44px and the wishlist Remove has a car-specific label.
- **Testing note (incident):** `storefront/.env` sets a Cloudinary cloud name, so a dev server started normally uploads trade-in photos to the real Cloudinary account. During the Phase 8 checks the trade-in test sent three upload requests of fake image bytes (about 170 bytes each) before this was noticed; the UI showed them rejected (no photo was added). Browser tests must start Vite with `VITE_CLOUDINARY_CLOUD_NAME=` (empty) so the uploader uses its local placeholder mode, and the test browser now blocks `*cloudinary.com/v1_1/*`.

## November 28 — Neon timezone confirmed (owner): GMT/UTC

- Production stores naive timestamps in UTC, so `apiDate.js` is correct as written (naive = UTC).
- `utils/accountDates.js` now parses every account date with `parseApiDate` and shows it in the viewer's local time zone; the display formats are unchanged. Date-only values (bookings, test-drive days) stay calendar days.
- Reserve modal "Hold expires": `formatAccountDayAtTime` → "Sat, Dec 12, 2026 at 5:38 PM" (no "GMT+5"), local time.
- Verified by Vitest in TZ=Asia/Karachi and TZ=UTC: a stored 12:00 UTC value shows 5:00 PM in Karachi and 12:00 PM in UTC; 21:30 UTC is the next day in Karachi; offsets and microseconds kept. The local test database's own time zone may differ from Neon, so local DB times were not used to judge this.
- Backend unchanged. Pages outside the account area and the Reserve modal (public car pages, staff dashboard) still use their old date code.

## November 28 — Phase 8b (finish the account area)

- **Purchase detail = the purchase card.** There is no separate purchase-detail route; `/account/purchases#sale-N` (used after checkout and from enquiries) scrolls to the card and now outlines it. No route added.
- **Checkout wrong password:** the purchase API returns 403 "Incorrect password" (not 401). The page maps 401/403 with that text to "Incorrect password. Please try again." on the password field; the call is already a password check, so the customer stays signed in. Submit rules unchanged (browser `required`, disabled while busy, refetching or short of funds).
- **Receipt printing:** Print still calls `window.print()`. New print rules make only the receipt visible (white, no site chrome); before, the whole page printed including header, sidebar and footer.
- **One primary action per card:** reservation → Complete purchase (active) / My purchases (converted) / View Receipt; test drive → View Car; Cancel is an outline button everywhere.
- **Shared local-time helper:** `utils/localDates.js` for public pages; car review dates now show in local time (naive API values are UTC). Staff portal dates are untouched (Phase 9).
- **Zone names removed:** the deal page hold expiry ("… GMT+5") now reads "Sat, Dec 12, 2026 at 5:38 PM". A search of the storefront found no other user-visible zone name.
- **Reservation receipt fields (pre-existing display bug, fixed in the display only):** the receipt API sends `reserved_at`, `vehicle_label`, `vehicle_price` and `balance_due_at_showroom`, but the old receipt read `created_at` and a `vehicle` object, so the date showed "—" and the car, vehicle price and balance due never appeared. The receipt now reads the API's field names (old names kept as fallbacks) and shows a refund line when the API sends one. Backend unchanged.
- **Print fix found while testing:** the first print rule hid the receipt too (CSS specificity) and left a blank second page; the final rule removes everything that is not the receipt or its ancestor from print layout. Checked with a real Chrome print-to-PDF: one A4 page.

## November 28 — Phase 8 fixes

- **Dialog footers (kit):** buttons size to their label (no equal-width columns, no clipping); below 480px they stack full width with the primary on top; from 480px one right-aligned row that wraps if needed. Replaces the Phase 7 equal-columns rule, which clipped "Cancel Reservation".
- **Failed list loads:** a page shows only the error Alert with Retry; the empty state appears only after a successful empty load (garage, service bookings fixed; the others already behaved this way and were re-checked).
- **Wallet statement:** card list below 1280px; from 1280px a table with the reference under the date (wider Description). Only the car name inside the sentence links to the receipt/purchase, plus "Deal #N" (or "View" when no car name is in the text).
- **Lining numerals:** `.ae-display` and the account h1 use `font-variant-numeric: lining-nums` (Playfair's old-style figures made "0" look like "o").
- **One date format in the account area:** "Nov 28, 2026, 4:53 PM" (`formatAccountDateTime`) for statement, deal history, deal hold expiry, receipts, trade-in inspections; notifications show it plus the relative time. The Reserve modal keeps "Sat, Dec 12, 2026 at 5:38 PM" (owner's earlier choice). Same event, same minute everywhere was verified with the browser in Asia/Karachi. Local testing note: the owner's local PostgreSQL runs in Asia/Karachi, so values filled by the database itself (now()) are 5 hours off compared with values the app writes in UTC; Neon runs in UTC, so production is consistent. Local test runs now start the backend with `PGTZ=UTC` (environment only, no code change).
- **Page-header actions:** `.ae-page-head` (shared CSS): title block first, actions/filters wrap under it on phones; the actions are kit split buttons with one-line labels; filter selects use `.ae-select`.
- **Kit icons added:** Car, Calendar, User, Message, Bell, Receipt, Tag (generic shapes) so Overview quick actions, the sidebar and notification types each have their own icon. Overview has no Back link; its summary cards use 1/2/3 columns and never truncate.
- **Service booking steps 2–4 and success:** option cards, date/time chips as in the test-drive dialog (dates wrap, no nested scroll area), kit Textarea, outline Back, split primary; success uses a success Alert and kit buttons. "Trade-In Submitted!" has a check icon.
- **Trade-in thumbnails:** shown from the chosen files (object URLs, matched in order to the new image URLs); a failed image shows a dark tile with the AutoEdge mark and "Photo N", never a broken-image icon. Upload code unchanged. Buttons full width and aligned at 390.
- **Enquiries (owner question):** the three "Finance enquiry — 2018 Ferrari 488 GTB" items for demo2 were created 12:19, 12:23 and 12:26 UTC on Nov 28 — three separate runs of my Phase 6 test suite, not a double click. NewEnquiryModal now also has a synchronous guard (a ref) so a second click before React re-renders cannot send twice (the button was already disabled while sending).
- Also: notification titles wrap; profile password fields use the same 2-column grid as the fields above; garage card links share one style; wishlist uses CarImage and the kit link style; deal action buttons are full width at 390 and wrap at 768; empty states for Reviews and Trade-Ins use the kit EmptyState; "No vehicle deals yet."

## November 28 — Phase 8c

- **Confirm dialogs** use the medium width so "Keep …" (left, secondary) and "Cancel …" (right, primary) sit side by side at 1280; below 480px they still stack with the primary on top. **Phone dialogs** are bottom sheets sized to their content (max full height, scroll inside), not full-height sheets.
- **Lining numerals everywhere:** `html { font-variant-numeric: lining-nums }` and `.ae-tabular` = `lining-nums tabular-nums` (`tabular-nums` alone had reset the figures to Playfair's old-style default on the Overview stat value).
- **Reservation "Reserved" date** reads `reserved_at` (the API field; `created_at` does not exist on reservations).
- **Badges:** Converted = success (green, check). Receipts use the shared StatusBadge, so a Cancelled receipt shows the red alert style with no tick.
- **Purchase terms disclosure:** a `<details>` with a chevron and a Show/Hide state; the text inside is the existing terms text.
- **Clock times:** `formatAccountTime` turns API clock strings ("09:00") into "9:00 AM" on test-drive cards, the cancel dialog, service booking lines, step 5, the success view and service receipts. Day numbers have no leading zero in every app-formatted date. Notification messages that contain their own date or time come from the API as text and are left unchanged (e.g. "on Dec 05, 2026 at 09:00").
- **Purchase card date:** uses the purchases API field `date` (= `sales.sale_date`), now shown with the time like the wallet statement (`formatPurchaseDate`, Vitest). On Neon (UTC) `sale_date` and the wallet payment's `created_at` are the same instant. The "Nov 29" seen locally was a local-database artefact: `sale_date` is filled by PostgreSQL `now()` in the local server's Asia/Karachi session (22:02) while the wallet row is written in UTC by the app (17:02). Local runs now start the backend with `PGTZ=UTC`; rows created before that stay 5 hours off locally. Backend unchanged.
- **Wishlist** stock uses the kit Badge (square). **Trade-in photos:** counts read "3 of 3 minimum, up to 8"; the "Cloudinary not configured" note shows only when `import.meta.env.DEV` (confirmed absent from the production build). Upload code unchanged.
- **Service booking step 3:** "AC Specialist" is no longer followed by a second "specialist".

## November 29 — Phase 9a (staff portal, first half)

- **Direction:** no earlier staff decision beyond "light theme, same tokens, grouped sidebar" (UI_SPEC 4.3), so the owner's default applies: night sidebar with the shield lockup, white content, red active marker; Playfair page titles (lining numerals), Inter elsewhere; tabular figures only on the sans font.
- **Palette switch in one place:** the staff Tailwind config points the legacy names (`bg-*`, `text-*`, `accent-blue*`, `status-*`) at the light palette and darkens the old light "-400" text shades, so pages not rebuilt yet (9b) are light and readable now.
- **New kit components (packages/ui-kit, synced to both apps):** `DataTable`, `StatCard`, `EmptyState`, table helpers (`nextSort`, `ariaSort`, `usesCardList`, `rangeText`, `pageWindow`, Vitest) and `utils/displayDates.js` (Vitest in Karachi and UTC). Gallery block "Staff patterns (Phase 9a)".
- **Legacy staff components keep their props** (`DataTable`, `StatusBadge`, `EmptyState`, `LoadingSpinner`, `ConfirmDialog`, `BackButton`, `ErrorBoundary`) but render the kit, so 9b pages already get the new table, badges (icon + text), skeletons and the kit confirmation dialog.
- **Top bar title** is plain text, not a heading (each page owns its single h1); titles now come from the menu labels for every section (before: 7 routes, "AutoEdge" elsewhere). No notification bell exists in the staff portal, so none was added. Logout is in the top bar and still in the sidebar.
- **Navigation data** moved from `Sidebar.jsx` to `layout/navigation.js` (same 16 items, same groups, same `hasModuleAccess` filtering; verified identical to the previous list and, per role, to the same filter at runtime).
- **Dates:** `utils/formatters.formatDate/formatDateTime` now use `displayDates` (UTC API values in local time, "Nov 28, 2026, 4:53 PM"), so every staff page that used them is converted. Pages with their own date code are listed for 9b. **Money:** `formatCurrency` shows whole dollars or two decimals ("$497.50", never "$497.5"; Vitest).
- **Errors:** list and widget load failures show only an error Alert with Retry (never with an empty state); a failed vehicle delete now shows its message (before: silent). The publish toggle shows a Toast. These are display only; the requests are unchanged.
- **Vehicle form:** labels now wrap their controls (associated), errors show an icon, icon-only image actions have accessible names, the year rule shows "Enter a year between 1900 and 2100." when it had no message.

## November 29 — Phase 9a fixes

- **Tables:** no sideways scrolling in any staff list. The kit DataTable decides table or cards from its container width (not the screen) and from the table's own narrowest width; `hideNarrow` columns; trailing "View ›" on every row; sort chevron right after the label everywhere. Vehicles merges make/model/year/colour/condition into one "Vehicle" cell; the sorts that lost a header stay reachable through a "Sort:" and an order select (same API sort keys, so behaviour is unchanged).
- **Chart "empty box":** measured, not a 0-width problem. At 390/768/1024/1280 the chart frame always had a real width; the screenshots were taken in the first 0.2–0.4 s (data still loading, then bars starting to grow). Fix anyway: `ChartFrame` draws only with a measured width (`chartSize`, Vitest) and sets `data-chart-ready` after the animation; screenshots wait for it.
- **Money:** two decimals everywhere in the staff portal; whole dollars only for big stat cards (`formatCurrencyWhole`, used by "Revenue (month)").
- **Drawer at 1024:** the dimmed overlay in the earlier 1024 screenshot came from the test script, which clicked the hidden (`lg:hidden`) menu button with JavaScript. A real user cannot open it there. The drawer is now also guarded in code (only mounts below 1024px), and the check clicks the hidden button at 1024 and 1280 and confirms nothing mounts.
- **Detail rows** use `DetailList` ("—" for any empty value); **placeholders** read "e.g. …"; **sidebar and drawer** use a thin dark scrollbar.

## November 29 — Phase 9b (staff portal, sales side)

- **Scope:** Today, Deals, Test drives, Sales and pickups, Record sale, Reservations, Commissions, Enquiries (list + thread), Customers (list + form). Requests, routes, roles and behaviours unchanged; backend untouched.
- **Display-only changes (behaviour kept):** the reservation cancel result was a browser `alert()`; it is now a kit Toast with the same text. Enquiry assign/status failures were silent; they now show an error alert. A failed enquiry "Assign to me" no longer hides the list (separate from the load error). The test-drive decline reason box keeps the same rule (button disabled until a reason is typed).
- **No new confirmation steps:** money and destructive actions that already had a confirmation keep it (reservation cancel + refund, customer deactivate/delete) in the kit dialog. Actions that never had one (test drive confirm, commission Approve / Mark paid, refund approval on a pickup) still run directly, so the workflow is unchanged. The owner can ask for confirmations later.
- **Test-drive form:** it offers a date only (no time choice), so no time chips were added.
- **Commission totals:** per page, from the same list request (the manager-only summary endpoint was not added to the page).
- **Kit DataTable fixes found in 9b:** measurement tied to the column set (Reservations fell back to cards at 1280 although dropping "Reserved" made it fit); `wide` columns for the card list.

## November 29 — Phase 9b fixes

- **Owner-approved wording:** empty states name the active search or filter; load errors read "<Things> could not load. Please try again." with Retry and never show technical text; Deals empty is "No vehicle deals yet."; Commissions "Totals for this page".
- **Tables scroll with the page** (no inner scroll area, header sticky under the top bar). This applies to every kit DataTable, including the 9a Vehicles list.
- **Disabled slanted buttons are clearly faded in the kit** (opacity 0.45). This also applies to disabled slanted buttons in the storefront, so both apps match.
- **Thread box:** fits short threads (three messages or fewer); longer threads scroll inside and open at the newest message.
- **Today dates:** only bare YYYY-MM-DD dates inside backend task text are reformatted in the frontend; the backend is untouched.
- **9b fixes 2:** the Enquiries row action reads "Assign" (icon + accessible name "Assign to me: <subject>") so the table fits at 1280. The Today date check used one temporary local test drive (#6), deleted after the screenshots.

## November 29 — Phase 9c (remaining staff pages)

- **Scope:** Trade-ins + acquisition panel, Restock priority, Reviews, Workshop jobs (list, form, technician view), Service bookings, Email log, Staff (list, detail, form, technician profile), Access unavailable. Requests, routes, roles and behaviours unchanged; backend untouched.
- **Display-only changes:** the Email log row that expanded in place now opens a dialog with the same message and Retry; success banners became toasts; Restock rank shows a priority badge (Top priority / High / Normal) next to the number; star ratings have words; the booking detail panel is the kit Drawer; the "Service Job" link in a booking opens inside the app instead of reloading the page.
- **Not added:** confirmations for actions that never had one (Hide review, trade-in Review/Make offer, restock, removing a part, confirming a booking already has its own dialog). Existing confirmations (deactivate/delete staff) keep their wording in the kit dialog.
- **Access unavailable:** the page is rebuilt; the rule stays: a role that opens a module it cannot use is redirected to its home page, and only an account with no modules sees this page.
- **Kit DataTable:** measures again after web fonts load.

## November 29 — Phase 9c fixes

- **Table or cards:** decided by a CSS container query (option a of the brief) because it is deterministic: table at 880px of content and wider, cards below; hide-when-narrow columns hidden by CSS under 1100px. Both views are rendered; the hidden one is display:none.
- **Pagination:** lists whose endpoint has no total (or returns everything) read the whole list once and page in the browser so the count is exact; lists with an API total page on the server. The backend is unchanged.
- **Staff forms:** inline validation replaces the browser bubbles; same rules (letter + number now checked in the browser, as the server already required).
- **Service booking detail:** centred kit dialog instead of the side drawer, like the other detail dialogs.
- **Test data:** pagination and behaviour checks ran on a throwaway copy of the local database (autoedge_demo_9cpag), dropped afterwards; the regular local database was not changed by this phase.

## November 30 — Phase 10 (final QA)

- **Expired session (401):** both apps sign out and go to `/login?expired=1&next=<page>`; the login page says "Your session has expired. Please sign in again." and returns to the page after signing in. `next` only accepts same-app paths (`utils/loginReturn.js`, shared, Vitest). Before, the staff portal went to /login with no message and no return.
- **Skip link** added to the staff portal (the storefront had one).
- **Customer test-drive picker:** opens on the first day from tomorrow that has a free slot (Mon–Sat, 30 days); a past day cannot be chosen. Dates are sent as the local calendar day; `toISOString()` sent the previous day for bookings made between local midnight and 5 AM in UTC+ zones. Today is no longer offered (the backend needs at least two hours' notice).
- **Customer service booking dates (bug found in 10.4):** the date list sent `toISOString()` (the UTC day), so between local midnight and 5 AM (UTC+5) the chosen day was sent as the day before and the backend answered "Booking date must be at least tomorrow". It now uses the same local-day helper as the test-drive picker (`components/cars/testDriveDates.js`). Verified at 03:02 local: booking created for the next day.
- **Forbidden pages (staff):** a role that opens a module it cannot use is still sent to its home page (Phase 9c fixes rule), and the home page now says "You don't have access to that page, so you were taken to your home page." (info notice, gone on the next navigation).
- **Staff portal code splitting:** every staff page is its own chunk (React.lazy); login and change password stay in the main bundle; PageWrapper shows the loading skeleton while a chunk loads.
- **Tap targets at 390px are at least 44px** in both apps: storefront footer links, header logo, account filter chips, bank-card eye and flip buttons, review Edit/Delete, trade-in Cancel Request, View Receipt, Mark all as read, Browse more cars; staff card-list open buttons, pagination (44px squares), filter chips, the Storefront Live/Hidden toggle and Handles-enquiries switch (44px in the card list, the old 32/36px in the table), drawer links, deal and staff-account links. Desktop sidebar links keep 40px.
- **Accessibility fixes from the axe scan:** decorative section numbers and the 404 numeral are drawn with CSS `content` (`.ae-deco`), so they are neither read nor contrast-checked as text; Contact details are one `<dl>` per row (valid structure, icons hidden); wishlist photo links are named; the Email log "Deal #" link moved out of the card's open button into its own Deal column (no nested controls).
- **Storefront layout shift (CLS 0.18–0.52 → 0):** while a page loaded, `main` was short and the footer sat in view, then jumped down. `main` is now at least one screen tall (`min-h-[100dvh]`); on short pages (login) the footer starts just below the first screen.
- **SEO/labels:** storefront `public/robots.txt` (allow all; account pages need a login anyway); staff `index.html` meta description; logo links named "AutoEdge Car Showroom home"; "Request this car: <car>" and the staff Live/Hidden toggle name now contain their visible text.
- **Lighthouse (local production builds, before → after):** storefront mobile performance home 93→94, list 69→92, detail 74→86 (median of repeat runs), login 92→94, account 78→100; desktop 79–91 → 99–100; storefront SEO 91→100; staff SEO 82→91; accessibility 98–100 and best practices 96–100 throughout. Staff main bundle 995 kB (293 kB gzip) → 369 kB (120 kB gzip). Best practices 96 on storefront home/list is console noise from local demo image URLs on a server that was not running during the test.
- **UI_SPEC** now opens with "0. Current rules (authoritative)"; older phase sections are the build record. New `docs/UI_ORGANISATION.md`.
- **QA method:** responsive/axe audit and Lighthouse ran against the local production builds (`vite preview`) and a throwaway copy of the local database; final screenshots came from the normal local database.

## November 30 — Phase 10 fixes

- **Dashboard "Monthly revenue":** the data was right (Nov $77,400); the chart lost its bar whenever it was redrawn. A re-measure (rotating a phone, resizing, a full-page capture) restarted the bar animation from zero height, and a momentary 0 width blanked the chart. Bars are now drawn without the entry animation, ChartFrame keeps its last real width when a measurement is 0, and the card shows a skeleton while loading (or before the frame has a width) and "No revenue yet" when no month has revenue (`components/charts/revenueChart.js`, Vitest).
- **Sales and pickups, recorded sales (owner's choice: View link only):** "Verify showroom payment" is a backend step for storefront purchases awaiting pickup (non-wallet); a sale recorded by staff has no deal, so the backend refuses it and Today has no task. The UI never had an action for recorded Pending sales (not before the overhaul either). Every sale row now has "View ›" (opens that sale), and a recorded Pending sale says "Recorded by staff: no pickup steps. Showroom payment verification is only for storefront purchases." No new state-changing action.
- **Photo fallbacks:** My Enquiries vehicle thumbnails and My Trade-ins photos use the kit `CarImage` (shield placeholder when missing or failing, as on Reservations); technician photos (service booking, Car service page) fall back to the initial (`components/common/PersonPhoto.jsx`). Account filter rows that scroll sideways hide their scrollbar (`ae-no-scrollbar`).
- **Email log cards:** Created and Sent stay on one line only in the table and may wrap in cards; "To" takes the full card width; Deal moved after Sent. Every field stays inside the card padding at 390 and 768.
- **Car detail at 390:** tested with real scrolling; the bottom "Reserve this car" bar never covers the car name or price (both are above it on load and move away when scrolling). The overlap in the full-page screenshot is a capture artifact (a fixed bar is painted once at the first screen's edge). No change.
- **Finance section on car detail:** one line under the Monthly EMI figure: "Estimates only. Demo project, no real financing." Button unchanged.
- **Backend issue found (not changed):** `GET /api/v1/dashboard/monthly` orders months oldest first and then applies `LIMIT 12`, so once there are more than 12 months of completed sales the chart shows the oldest twelve, not the latest. Fix belongs in the backend (order newest first, limit, then reverse).

## November 30 — F1: forgot password (branch `f1-forgot-password`, not merged)

Owner's answers to the Phase 0 questions, and the rules they produced:

- **Can't access your email:** the forgot-password page shows a contact card with the showroom phone and hours (option b). Staff check identity, correct the email on the customer form if needed (that also changes the login email) and press "Send password reset link". No guest enquiries, no "Account" enquiry category.
- **Staff never set customer passwords.** The staff "Set / reset password" button, the password fields on the staff create form and the API paths behind them are removed. A staff-created customer gets an account with an unusable password (bcrypt hash of a discarded random secret, so `password_hash` stays NOT NULL) and a set-password email; that link lasts `PASSWORD_SETUP_TTL_HOURS` (72). A customer without an account signs up on the website with the same email, which links to their existing record.
- **Tokens:** `secrets.token_urlsafe(32)`, only the SHA-256 hash stored in `password_reset_tokens`; single use; reset links last `PASSWORD_RESET_TTL_MINUTES` (60). Issuing a new link revokes older unused links (`revoked_at`); using a link revokes the rest. Rows are never deleted (audit trail: `requested_by_user_id` = staff who sent it, NULL = the customer asked; `used_at` = password set). Added columns beyond the brief: `purpose` (reset/setup) and `revoked_at` (so "replaced" is not recorded as "used").
- **Limits (counted from the table):** 3 links per account per hour (all links), 10 public requests per IP per hour. Over the limit the public endpoint still gives the same answer and issues nothing, so the newest earlier link keeps working (the owner cannot be locked out). Staff hitting the account limit get a clear 429.
- **Same answer:** `POST /store/auth/forgot-password` always returns 200 with "If an account exists for this email, we sent a link. It works for 60 minutes." The same lookups run for unknown emails; the email is sent by a background task.
- **The link is never stored or shown:** link emails are built in memory and sent from memory; the outbox row (`email_outbox.is_sensitive`) keeps a placeholder body and no render context; provider errors are scrubbed of the token. The staff Email log shows these rows as "Password reset email" with status only and refuses Retry. The background email loop never sends them; a link email still Queued after 15 minutes is marked Failed ("Send a new password reset link").
- **Sessions:** `customer_accounts.auth_version` is in every customer token and checked in `get_current_customer` (tokens without one count as 0). Reset and change-password raise it; change-password returns a fresh token for the session that made the change. A successful reset also marks the email verified, creates a "password_changed" notification and email, and does not sign the customer in.
- **One password rule** (`app/core/passwords.py`) for registration, change-password and reset. The storefront shows the sign-up rule list on the reset page too.
- **Client IP:** the Procfile runs uvicorn with `--proxy-headers --forwarded-allow-ips="*"` so Railway's forwarded client IP is used for the per-IP limit.
- **Reset page:** the token is read once and removed from the address bar (`history.replaceState`); a `no-referrer` meta tag while the page is open, plus `Referrer-Policy: no-referrer` and `Cache-Control: no-store` for `/reset-password` in `storefront/vercel.json`.
- **Emails keep the existing dark layout** (no restyle in F1).
- **Separate finding, not changed:** `get_optional_customer` in `app/api/deps.py` calls `get_current_customer.__wrapped__`, which a plain function does not have, so it always returns None. It has no callers today.


## November 30 — UI rule and emails on the new UI (branch `email-new-ui`, not merged)

- **Standing UI rule (owner, permanent):** everything created or changed must follow the new UI; a change that uses the old look is a bug. Stated at the top of CLAUDE.md and HANDOFF.md with the UI compliance checklist.
- **Emails:** one shared layout (`backend/app/emails/layout.py`); colours only from `tokens.json` via the generated `backend/app/emails/tokens.json` and `theme.py`. Logo: text wordmark + tricolour rule, no hosted image. "Reservation expiring soon" kept on the new layout with no trigger. Emoji removed, sentence case for headings and buttons, subjects unchanged. Every email has a plain-text part; values are escaped. Details: docs/EMAIL_UI.md.
- **UI gap audit:** docs/UI_GAP_AUDIT.md. Low-risk items fixed (token aliases, star colours, chart colours, compare tint, 4px radius on account pages); questions Q1–Q7 open (legacy palette into tokens, bank card corners, kit controls in the account area, dead components, copy case, theme-color, storefront error boundary).
- **Guards:** `backend/tests/test_email_layout.py` (layout marker, token-only colours, no old colours or emoji, escaping, WCAG AA, token copy in sync, no hex in email code) and `packages/ui-kit/src/colours.test.js` (Vitest in both apps fails on a hex colour in `src/` outside generated token CSS, the dev gallery and the listed legacy palette).

## November 30 — Owner's answers to the UI gap questions (branch `email-new-ui`)

- **Q1:** the hand-tuned colours are tokens now (`paper-2`, `status-*`, `card-front-end`, `scroll-*`, `scroll-dark-*`) with their existing values; no visible change. The unused staff `teal-400` override was dropped. The colour guard has no exceptions any more and also checks the staff `tailwind.config.js`.
- **Q2:** the demo bank card keeps its rounded corners (it depicts a real card).
- **Q3:** account-area controls on kit components is a separate task (T1 in UI_GAP_AUDIT.md), after the expo.
- **Q4:** `PasswordField`, `StockBadge` and `CommissionLineChart` deleted (unused).
- **Q5:** account menu "Test drives", "Trade-ins", "Service bookings"; "Save changes" on Reviews.
- **Q6:** `<meta name="theme-color">` = `paper` (white) in both apps, written by `sync.mjs`.
- **Q7:** storefront error boundary: kit error state, "Try again" (reload) and "Back to home", fixed copy only (no error text or stack), resets on navigation.
- The owner's Toyota C-HR photo files in the repo root are ignored, not committed.

## December 1 — Listing images (branch `image-sizing`, not merged)

- **Upload:** staff upload through `POST /vehicles/images/upload`: content-checked by Pillow (JPEG/PNG/WebP only), 10 MB and 25 MP caps, at least 1280 px wide (warning below 1600), ratio 1.3–2.0, `exif_transpose` before metadata is removed, re-encoded, signed upload to Cloudinary folder `autoedge/vehicles`, per-user rate limit, vehicles write access, 503 "Image upload is not configured" without the three `CLOUDINARY_*` variables. URLs stored in the existing columns; no migration.
- **Folder rule:** new or changed listing URLs must be from `autoedge/vehicles` of our cloud; saved URLs stay valid (customer trade-in photos can never be put on a listing).
- **Alt text:** generated from the vehicle and photo position; not stored.
- **Hotlinks:** kept, shown with the safe fallback; the owner replaces them after running the read-only query.
- **Presets:** hero 16:9 (phones 3:4 below 640 px), tile 3:4, card/compare 4:3, gallery 4:3, thumb 4:3, lightbox uncropped (`c_limit`), og 1200×630 built but unused; `c_fill,g_auto,f_auto,q_auto` + srcset; no `dpr_auto`.
- **New cars:** mileage under 100 km, in the API (create and one-field edits) and the staff form; no database CHECK.

## December 1 — Car photo boxes are 16:9 (branch `image-ratio`)

- The owner's photos are 16:9, so the card, gallery and thumbnail presets and boxes (and compare, wishlist, account chips, staff previews) changed from 4:3 to 16:9. Earlier decision "box ratios from the box shapes" is replaced by "boxes follow the photo shape".
- Hero (16:9 + 3:4 phone crop), body-type tiles (3:4) and the uncropped lightbox are unchanged. The phone gallery stays 16:9 (3:2 not recommended).
- Staff upload hint: "Best: 16:9 landscape, car centred and filling about 65 to 70 percent of the width with empty space around it."

## December 1 — Phase-0 polish (branch `phase0-polish`)

- **Email buttons** are slanted like the site (border triangles in solid card colours, VML for Outlook on Windows); a client that cannot draw the slant shows the upright button.
- **Compare bar (owner A and C):** only on `/cars`, `/cars/:id` and `/compare`; one instance in the site shell; page padding equals its measured height; on a selected car's own page it says "Choose another car to compare"; no "Compare now" on the compare page itself. Compare suggestions are the next brief.
- **Hero controls:** Pause moved to the bottom control row (first in tab order); `scroll-padding-top` for the sticky header (and the second sticky bars), `scroll-padding-bottom` for the fixed bottom bars.
- **AuthSidePanel:** one brand panel (shield + AUTOEDGE, tricolour rule, "Drive your legacy", a page line, optional `image`, hidden below 1024px) for sign in, sign up, forgot and reset password, About and Contact.

## December 1–2 — Phase-1 flows (branch `phase1-flows`)

- **Refund rule (owner):** an approved cancellation of a fully paid sale before pickup refunds **80%** of cash and wallet payments to the demo wallet; the showroom keeps a **20%** cancellation fee (`SALE_CANCELLATION_REFUND_PERCENT = 80`). Replaces the earlier 20% refund. Historical rows unchanged; read-only query for Neon in NOTIFICATIONS_AUDIT.md.
- **Notifications:** one catalogue (`customer_events.EVENTS`); `notify()` refuses unknown types; every customer-facing status change sends a catalogued notification or is listed as silent with a reason (guard test). Each new event also queues an email with the shared notice layout.
- **Decline:** managers can decline a cancellation request (`POST /sales/{id}/decline-refund`, optional reason). No column added: the request is closed and the `sale_cancellation_declined` notification is the dated record used by the timeline.
- **Compare suggestions:** rules only (body type +3, price within 25% +3, brand +2; ties by closest year then price), in stock, excluding selected cars, up to 4; never added automatically.
- **Service bookings:** one car cannot have two open bookings that overlap in time (durations from the service types). Fee payment unchanged.
- **Map and address:** "Near Teen Talwar, Clifton, Karachi (demo)"; map marker at the OpenStreetMap Teen Talwar memorial, 24.8338179 N, 67.0336660 E (the brief's starting point 24.817 N, 67.033 E is about 1.9 km south of it). "Demo location, not a real showroom".

## December 2 — Panel art (branch `panel-art`)

- **Auth pages:** the shared AuthSidePanel uses the owner's `brand/auth-panel-portrait.jpg` by default (log in, sign up, forgot and reset password). Logo, tagline and page line stay on top; token-colour scrims (night) on the text side, top and bottom keep AA contrast; `object-position: 62% 45%` keeps the shield in view at 1280 and 1920. Decorative (`alt=""`, `aria-hidden`), explicit size, lazy, async decode, low priority, and a `<source>` limited to 1024px and up so phones fetch nothing.
- **About (owner answer):** `brand/panel-wide.jpg` already contains the shield, "AUTOEDGE" and "Drive your legacy", so the About story panel shows it whole at 16:9 and puts only the page line and the demo note on a night strip below; the brand words stay as screen-reader text. Options offered: image carries the brand (chosen), panel text over the image, skip About.
- **Not changed:** Contact (now the map), Home, About "Visit us", Service call-to-action, EMI box and Trade-in box already have real content.

## December 2 — Phase-1 fixes (branch `phase1-fixes`)

- **Demo addresses (owner rule):** never emailed. The one send path (`email_service.send`) checks the address first and marks the row **Skipped** with "Demo address, not sent". Reserved names always count: example.com, example.org, example.net (and subdomains), anything ending in .test, .invalid, .localhost, .example; `EMAIL_SUPPRESS_DOMAINS` still adds more. This replaces the old "Suppressed" status for new rows (older rows keep it; the filter tab stays). The manager's test email to a demo address answers 422 with that reason. With no provider configured, rows are still created as Skipped "Email provider not configured" at queue time (unchanged).
- **Customer times (owner rule):** shown in the showroom zone with a label, "3:30 PM (Karachi time)", by one formatter (`app/core/showroom_time.py`; zone = `settings.SHOWROOM_TIMEZONE`). Stored instants (pickup deadline, inspection) are naive UTC and are converted; test drive and service slots are already showroom wall-clock times and are not shifted. Dates read "Dec 5, 2026".
- **Staff test drive time:** staff may move a drive to another hourly slot (9 AM to 5 PM, Mon to Sat, not in the past, same as online). A taken slot is refused (409, existing unique index); a time is never cleared; the customer gets "Test drive moved" with the new time. Date-only edits behave as before.
- **Booking page tests:** full page tests run in jsdom (storefront devDependency `jsdom` 30.1.3, enabled per file with `// @vitest-environment jsdom`).

## December 2 — Card system (branch `card-system`)

- **One demo card per customer (owner):** table `customer_cards` (unique customer, unique 16-digit Luhn number with
  the fake issuer prefix 990001, expiry 5 years from issue, status Active/Frozen). Migration 0018 is additive and
  reversible and backfills a card for every customer. Design: docs/CARD_SYSTEM.md.
- **Payments use the card CVV, not the password (owner):** reservation deposit, car purchase and service booking fee.
  The password stays for log in, change password and reset links. Top-ups, refunds and staff actions need neither.
- **CVV derived, never stored (owner):** HMAC-SHA256 under `CARD_CVV_SECRET` of card id + expiry, 3 digits, constant-time
  compare; missing or short secret = card payments refused (503), no fallback.
- **CVV shown on the card back to the signed-in customer (owner, option "keep it simple").** Trade-off accepted: the
  CVV proves less than the password did, because anyone holding the customer's session can flip the card and read
  it, so a stolen session can now pay. Acceptable for a demo with no real money; the stricter alternative (reveal the
  CVV only after typing the password once per session) was offered and not chosen.
- **Lockout:** 5 wrong CVVs in 15 minutes pause card payments on that card for 15 minutes; messages never say which
  detail was wrong; frozen and expired cards are refused without counting an attempt.
- **Customers without a wallet (owner):** they get a card but still cannot pay (unchanged).
- **Emails (owner):** one email per payment; "paid by card" is part of the reservation, purchase and service
  confirmations. "Card payment authorised" is an in-app notification only (catalogue flag `email=False`). "Card
  payment declined", "Card frozen" and "Card unfrozen" send email. All four are in the notification catalogue and the
  guard tests.
- **Staff:** see the card's last 4 digits and its status on the customer page; never the full number or a CVV.
- **docs/ERD/ (owner):** updated in place, left uncommitted.

## December 2 — Demo card artwork v2: contrast readings (branch `card-styling-v2`)

The card is the owner-approved mock-up drawn exactly (300 × 189 viewBox, band on the right of both faces). Text boxes were
measured in Chrome against their worst pixel, with the thin white line excluded (owner: it may cross glyph pixels).

- **Opacity changes (owner, option 2, applied narrowly):** back "AUTOEDGE DEMO BANK" 50% → 65%; the small label style
  ("VALID THRU" and "CARD HOLDER", which share it) 60% → 80%, in every state and on the compact card. Geometry, colours
  and layout unchanged.
  - Back "AUTOEDGE DEMO BANK": active 3.88–3.92 → **5.40–5.48:1**, expired 3.88–3.91 → **5.40–5.46:1**, frozen
    3.05–3.10 → **4.01–4.10:1**.
  - "VALID THRU": active 2.30 → **3.00:1**, frozen 2.98 → **3.98:1**, expired 4.59 → **6.91:1**. It still crosses the green
    line (white on the brand green is at most about 3.9:1, so no opacity can bring it to 4.5).
  - "CARD HOLDER": active 6.58 → 11.17:1, frozen 5.56 → 8.65:1.
- **Accepted as designed (owner):**
  - "AE" monogram, decorative watermark at 14%: 1.24:1 (active), 1.37:1 (frozen), 1.43:1 (expired).
  - Green-line crossings: card number 3.85:1, expiry "12/31" 3.85:1 (front, active); back "DEMO CARD, NO REAL MONEY"
    3.00:1 (active), 3.98:1 (frozen).
  - "VALID THRU" over the green line: 3.00:1 (active), 3.98:1 (frozen) (owner, accepted after the opacity change).
  - Frozen back "AUTOEDGE DEMO BANK" (65% white on the slate base): 4.01–4.10:1 (owner, accepted after the opacity change).
- **"CARD HOLDER" stays at 80% (owner),** the same small label style as "VALID THRU".
- **No open contrast items remain** for the card.
- Full readings: docs/UI_MIGRATION/card-styling-v2/checks.json (107 text boxes, 72 at 4.5:1 or more).

## December 2 — Card name gap (branch `card-name-gap`)

- **Expiry moved (owner):** "VALID THRU" and the expiry moved from x 130 to x 210 (300 × 189 viewBox) so a name never
  runs into the date ("MUSTAFA SHAMS 12/31"). The band and its lines cover about x 138–206 at that height; x 210 is the
  nearest dark space right of the thin white line. The long-name squeeze (over 14 characters → 104 units) is kept; no
  other geometry changed.
- **Effect on the accepted readings:** the expiry and "VALID THRU" no longer cross the green line. "VALID THRU" is now
  7.45–9.16:1 (was 3.00 / 3.98) and the expiry 10.36–10.48:1 (was 3.85), so those two accepted exceptions no longer
  apply. The other accepted readings (monogram, card number, back demo note, frozen back bank name) are unchanged.

## December 2 — VIN rules (branch `vin-rules`)

Full design and survey: docs/VIN_RULES.md.

- **Rule (owner, Option A of the format question): strict international VIN.** Normalise first (trim, remove spaces and
  dashes, upper case); valid = exactly 17 characters from `A–H J–N P R–Z 0–9` (no I, O or Q). No check-digit test. One
  message in both apps: "VIN must be 17 characters: letters and numbers only (no I, O or Q)." Enforced on the server
  for every entry route; the forms mirror it and both are tested against the same cases (`packages/ui-kit/vin-cases.json`).
- **Where a VIN is required (owner, Option C):** as today, at handover and trade-in intake; validated and de-duplicated
  everywhere (listing, unit, trade-in, garage). Stock is not redesigned into a VIN list.
- **Customer trade-in request (owner):** a required VIN field with a short hint on where to find it. A VIN already in our
  system is never blocked: the request is saved and staff see a warning on the trade-in. The customer's VIN is never
  shown on public pages.
- **Garage cars (owner):** format rule applies; the field stays optional; not checked against our stock (a sold car and
  the buyer's garage car share a VIN by design).
- **Duplicates ("in our system"):** listing VINs, current stock units not yet collected by a buyer, and held trade
  acquisitions, compared normalised. A car we sold can come back as a trade-in.
- **Old invalid VINs (owner):** never rewritten; the format checks are `NOT VALID`, and the next edit of such a row must
  correct the VIN (friendly 422 message). The migration runs only after the owner confirmed on Neon that no stored VIN
  is invalid: confirmed 2026-12-02 (0 invalid, 0 duplicates; the one test value in `customer_vehicles` cv_id 1 was
  cleared by the owner before the migration).
- **Migration guard (owner):** `0019_vin_rules` stops only on normalised duplicates **within** one table (and on values
  longer than 17); expected duplicates across tables do not stop it.
- **Future steps (not built):**
  - Option A: one VIN per physical unit, entered when stock is added, so stock count = number of VINs.
  - Japanese chassis numbers (e.g. `NZE121-1234567`) fail the 17-character rule; later a separate chassis-number field
    or a second accepted format for imports.

## December 2 — Staff panel art (branch `staff-panel-art`)

- **Staff sign-in panel (owner):** the staff `AuthLayout` panel (Sign in, Change your password) uses the same brand
  portrait as the storefront auth pages, copied unchanged into `frontend/public/brand/`, with the same rules: decorative,
  sized, lazy, low priority, `object-fit: cover` keeping the shield on the right, token scrims over the text, requested
  only from 1024px, the night panel underneath if the image fails.
- **Layout detail:** the staff `<picture>` is absolutely positioned so the lockup stays at the top of the panel.
- **Survey rule (owner):** the artwork goes only on dark blocks that are still empty, never on blocks with real content.
  Only the staff sign-in panel qualified. Open for the owner: the home hero fallback (holds content) and whether the
  storefront auth panel's lockup should also move to the top.

## December 3 — Staff multi-upload (branch `staff-multi-upload`)

- **Photo limit (owner, asked 2026-12-03):** keep 9 photos per listing: 1 main + 8 additional, as before. Picking
  several files fills the free places up to that; usable files beyond the free places are skipped, and the message says
  how many and why.
- **Concurrency:** 2 uploads at a time (`UPLOAD_CONCURRENCY` in `frontend/src/utils/photoUploads.js`). The server's
  limit of 30 uploads per 10 minutes per user is enough for a full listing plus retries. No backend change.
- **Checks before sending:** the browser checks only type (JPEG, PNG, WebP) and size (10 MB). Width (1280 px) and shape
  (1.3 to 2.0) stay with the server, which reports the reason on that file's row; a browser decode can disagree with the
  server on phone photos turned by EXIF, and a wrong local refusal would block a good photo. A file refused by the quick
  check does not use a photo place and has no Retry (it would fail again); files refused by the server can be retried.
- **Order and main photo:** new photos are placed when the round finishes, after the existing ones and in the order
  picked (not the order they finished). If the listing has no main photo, the first one becomes main. A retried photo
  is added after the photos already placed.
- **While uploading:** Upload, Retry, Update/Add and Cancel are disabled; closing or reloading the tab and following a
  link in the portal ask for confirmation, and so does Back. (The staff portal uses `BrowserRouter`, so React Router's
  navigation blocker is not available; links are caught with a click listener instead.)
- **Save error:** stays at the bottom of the form, and now scrolls into view and takes focus when it appears.
- **Label:** "Upload photo" became "Upload photos"; same button, colour and size.
