# VIN rules (owner decision: Option A, strict international VIN)

Status: **built on branch `vin-rules` (Phase 1), not merged or deployed.** The owner's answers to the Phase 0 questions are in
section 4 and in docs/DECISIONS.md. The deploy order is in docs/HANDOFF.md.

Rule: normalise first (trim, remove spaces and dashes, upper case); valid = exactly 17 characters, A–Z except I, O, Q,
and 0–9 (`^[A-HJ-NPR-Z0-9]{17}$`); no check-digit test. Required for every car; unique among cars; enforced on the
server for every entry route; column length 17; existing data never rewritten. Message in both apps:
**"VIN must be 17 characters: letters and numbers only (no I, O or Q)."**

## 1. Where a VIN lives today

| Table . column | Type | Nullable | What it is | Written by | Today's checks |
|---|---|---|---|---|---|
| `vehicles.vin_number` | VARCHAR(30) | yes | VIN on a **listing** (a listing can hold several physical cars, `stock_quantity`) | Staff vehicle form (`VehicleFormPage.jsx`, optional free text) → `POST/PUT /vehicles` (`schemas/vehicle.py`, `crud_vehicle.py`) | Unique index `vehicles_vin_number_key` on the raw value (case and spaces not normalised); no format check |
| `inventory_units.vin` | VARCHAR(17) | yes (NULL until verified) | VIN of one **physical car**; units are created without a VIN by the `stock_units_on_insert` trigger and restock | Staff **handover** (`POST /sales/{id}/handover`, `deal_service.handover`) and trade-in **publication** (`trade_acquisition.py`) | `ck_unit_verification` CHECK (`^[A-HJ-NPR-Z0-9]{17}$` with verifier and date); partial unique index `uq_current_unit_vin` (not superseded) |
| `trade_acquisitions.vin` | VARCHAR(17) | yes (NULL until intake) | VIN of a trade-in car the showroom is taking | Staff **intake** in `AcquisitionPanel.jsx` → `POST /trade-ins/{id}/acquisition` (`trade_acquisition.py`, regex check) | Partial unique index `uq_held_trade_vin` (held, not listed); intake refuses a VIN already in current inventory |
| `customer_vehicles.vin_number` | VARCHAR(30) | yes | A car in a customer's **garage** (their own cars for servicing; bought cars are added at handover) | Storefront garage form (`GaragePage.jsx`, optional, max 30) → `POST/PUT /store/garage`; handover writes the verified VIN | None (only "the VIN recorded at handover cannot be changed") |
| `trade_in_requests` | — | — | The customer's **trade-in request has no VIN field**; staff enter the VIN at intake | — | — |

Shown in: staff vehicle detail and search (`VehicleDetailPage.jsx`, vehicle search includes the VIN), staff pickup and
trade-in screens, storefront garage and purchases (the buyer's own VIN), the "car collected" notification and email (the
buyer's own VIN). **Public pages and the public API never show a VIN** (`schemas/public.py`, `routes/public/*`).
Not present in: seed data (`storefront_seed.py` sets no VIN), import scripts, PDFs.
Existing VIN handling: `deal_service.handover` and `trade_acquisition.py` already trim, upper-case and check the
pattern (two copies of the regex, two different messages); the staff forms have `maxLength`/`pattern` hints only.
Tests that touch VINs: `test_staff_portal.py` (handover, trade-in), `test_deal_migration.py`, `test_notifications.py`.

## 2. Read-only queries for Neon

Run in the Neon SQL editor (both are `SELECT` only). Results on the local demo database are below each.

```sql
-- (a) VIN quality per column. Normalised = trim, spaces and dashes removed, upper case.
WITH vins AS (
  SELECT 'vehicles.vin_number' AS source, vehicle_id::text AS row_id, vin_number AS raw FROM vehicles
  UNION ALL SELECT 'inventory_units.vin', unit_id::text, vin FROM inventory_units
  UNION ALL SELECT 'trade_acquisitions.vin', trade_in_id::text, vin FROM trade_acquisitions
  UNION ALL SELECT 'customer_vehicles.vin_number', cv_id::text, vin_number FROM customer_vehicles
), checked AS (
  SELECT source, row_id, raw, upper(regexp_replace(coalesce(raw, ''), '[[:space:]-]', '', 'g')) AS norm FROM vins
)
SELECT source,
       count(*)                                                                 AS total_rows,
       count(*) FILTER (WHERE norm = '')                                        AS empty,
       count(*) FILTER (WHERE norm ~ '^[A-HJ-NPR-Z0-9]{17}$' AND raw = norm)    AS valid_as_stored,
       count(*) FILTER (WHERE norm ~ '^[A-HJ-NPR-Z0-9]{17}$' AND raw <> norm)   AS valid_after_normalising,
       count(*) FILTER (WHERE norm <> '' AND norm !~ '^[A-HJ-NPR-Z0-9]{17}$')   AS invalid,
       (array_agg(row_id || ': ' || raw ORDER BY row_id)
          FILTER (WHERE norm <> '' AND norm !~ '^[A-HJ-NPR-Z0-9]{17}$'))[1:5]    AS invalid_examples
FROM checked GROUP BY source ORDER BY source;
```

Local demo database:

| source | total | empty | valid as stored | valid after normalising | invalid |
|---|---|---|---|---|---|
| customer_vehicles.vin_number | 2 | 0 | 2 | 0 | 0 |
| inventory_units.vin | 57 | 55 | 2 | 0 | 0 |
| trade_acquisitions.vin | 1 | 1 | 0 | 0 | 0 |
| vehicles.vin_number | 22 | 22 | 0 | 0 | 0 |

```sql
-- (b) Duplicates after normalising: the same VIN more than once, within one table and across tables.
WITH vins AS (
  SELECT 'vehicles.vin_number' AS source, vehicle_id::text AS row_id, vin_number AS raw FROM vehicles
  UNION ALL SELECT 'inventory_units.vin' || CASE WHEN superseded_by_trade IS NULL THEN '' ELSE ' (superseded)' END,
                   unit_id::text, vin FROM inventory_units
  UNION ALL SELECT 'trade_acquisitions.vin', trade_in_id::text, vin FROM trade_acquisitions
  UNION ALL SELECT 'customer_vehicles.vin_number', cv_id::text, vin_number FROM customer_vehicles
), norm AS (
  SELECT source, row_id, upper(regexp_replace(coalesce(raw, ''), '[[:space:]-]', '', 'g')) AS vin FROM vins
)
SELECT vin,
       count(*)                                   AS occurrences,
       count(DISTINCT source)                     AS tables,
       string_agg(source || ' #' || row_id, ', ' ORDER BY source, row_id) AS rows,
       CASE WHEN count(DISTINCT source) = 1 THEN 'within one table' ELSE 'across tables' END AS kind
FROM norm WHERE vin <> ''
GROUP BY vin HAVING count(*) > 1
ORDER BY kind DESC, occurrences DESC, vin;
```

Local demo database: **2 rows, both expected, none within one table**: `JTDKN3DU0A0100001` and `JTDKN3DU0A0100002`, each a
sold `inventory_units` row and the buyer's `customer_vehicles` (garage) row created at handover. A garage car sharing
the VIN of the unit it was bought as is correct, not a duplicate.

## 3. What is built

**One rule, two mirrors, one set of cases.**
- Backend: `backend/app/core/vin.py`: `normalise_vin` (trim, remove spaces and dashes, upper case), `is_valid_vin`,
  `validate_vin` (raises with the owner's message), and the Pydantic types `Vin` (required) and `OptionalVin` (blank
  becomes no VIN). Every request schema that carries a VIN uses one of them, so the rule holds on every entry route. The
  two older regex copies (handover, trade-in intake) now call it.
- Message, the same in both apps: "VIN must be 17 characters: letters and numbers only (no I, O or Q)." A missing
  required VIN gets the same message (not a generic "Field required").
- Frontends: `packages/ui-kit/utils/vin.js` (synced to both apps' `src/utils`) and the kit field `VinInput`: upper-cases and
  strips spaces and dashes as you type, stops at 17, shows a live `12/17` counter (green at 17), shows the message after
  the field is left or when the form is sent, works at 390px.
- **Parity:** `packages/ui-kit/vin-cases.json` (19 cases: raw → normalised → valid). `backend/tests/test_vin.py` and both
  apps' `src/utils/vin.test.js` read the same file, so the server and the forms agree case for case.

**Where the VIN is entered**

| Place | App | Required? | Duplicate handling |
|---|---|---|---|
| Listing (vehicle form) | staff | optional, format checked | refused (409), message at the field |
| Handover ("VIN on unit #N") | staff | required (as before) | refused (as before: unit and listing checks) |
| Trade-in intake | staff | required (as before) | refused (409) |
| Trade-in request | storefront | **required (new)**, with a hint on where to find it | **saved and flagged for staff, never blocked** |
| My garage car | storefront | optional, format checked | not checked (a customer's own car) |

**Uniqueness ("already in our system").** `backend/app/services/vin_service.py` `find_vin_holder` compares normalised
values on both sides against: listing VINs, current stock units (not superseded, and not already collected by a buyer:
a car we sold can come back as a trade-in), and held trade acquisitions. The duplicate message names the record:
"This VIN is already in our system (listing #3). Check the VIN, or update the existing record." The existing per-table
unique indexes stay as the database backstop.

**Customer trade-in duplicate:** the request is saved. When staff open it, they see the customer's VIN and, if it is in
our system, a warning: "This VIN is already in our system (listing #3). Check it with the customer before you make an
offer." It is computed when the request is opened; there is no extra column. The customer's VIN is shown only to that
customer and to staff, never on public pages (tested).

**Old rows with an invalid VIN.** Nothing is rewritten. Because the format checks are `NOT VALID`, PostgreSQL still checks a
row whenever it is updated, so the app asks staff (or the customer, in the garage) to correct the VIN in the same save:
"The saved VIN on this record is not valid. VIN must be 17 characters: letters and numbers only (no I, O or Q). Correct
it to save your changes." (422). On Neon there are none (owner's read-only check: 0 invalid, 0 duplicates).

**Migration `0019_vin_rules`** (additive, reversible, one transaction, existing values untouched):
1. Guard first: stops with "VIN rules migration stopped, nothing was changed: ..." if any listing or garage VIN is longer
   than 17 characters, or if normalised duplicates exist **within** one table (listings, current units, held trade-ins,
   garage cars). Duplicates **across** tables are expected (a sold unit and the buyer's garage car) and do not stop it.
2. `vehicles.vin_number` and `customer_vehicles.vin_number`: VARCHAR(30) → VARCHAR(17). Downgrade restores 30.
3. New `trade_in_requests.vin` VARCHAR(17) NULL with index `ix_trade_in_requests_vin` (old requests stay NULL).
4. `CHECK (col IS NULL OR col = '' OR col ~ '^[A-HJ-NPR-Z0-9]{17}$') NOT VALID` as `ck_vehicles_vin`,
   `ck_customer_vehicles_vin`, `ck_trade_in_requests_vin`, `ck_trade_acquisitions_vin` (inventory units already had one).
5. Tested locally: upgrade, downgrade, re-upgrade on a throwaway copy of the demo database and in `test_vin.py`.
6. `scripts/post_migration_check.py`: head `0019_vin_rules`, the new column, every VIN column 17 long, the four checks,
   0 invalid stored VINs, 0 normalised duplicates within a table.

## 4. Owner decisions (Phase 1 "go", 2026-12-02)

1. **Option C:** VIN stays required at handover and trade-in intake, as today; validated and de-duplicated everywhere
   (listing, unit, trade-in, garage). Stock is not redesigned into a VIN list. Option A (one VIN per physical unit when
   stock is added) is a recorded future step.
2. The customer trade-in request gets a **required** VIN field with a short hint (registration book or the corner of the
   dashboard).
3. Garage cars: format rule applies; the field stays optional.
4. Old invalid VINs: the `NOT VALID` check stays and staff fix the VIN at the next edit. The migration runs only after the
   owner confirmed on Neon that no stored VIN is invalid (done: 0 invalid, 0 duplicates; every VIN column was empty
   apart from one test value in `customer_vehicles` cv_id 1, which the owner cleared before the migration).

## 5. Future steps (not built)

- **Option A:** one VIN per physical unit, entered when stock is added (new listing, restock, trade-in intake), so stock
  count = number of VINs.
- **Japanese chassis numbers** (e.g. `NZE121-1234567`: shorter than 17, with a dash) are common in Pakistani showrooms and
  fail this rule. Later: a separate "chassis number" field or a second accepted format for imports.
