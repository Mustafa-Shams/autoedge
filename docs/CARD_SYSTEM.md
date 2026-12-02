# Card system — one demo card per customer, payments authorised by CVV

Status: **built on branch `card-system`** (Phase 1 after the owner's "go", December 2, 2026). Not merged, not deployed; migration `0018_customer_cards` tested locally only. Owner answers to section 8 are at the end.

Owner decisions this design follows: every customer has exactly one card; card numbers are unique (unique index);
the CVV is derived and never stored; payments use the card CVV instead of the account password; clicking the card
flips it with an animation (no flip button); the back shows the CVV; the front shows the number and expiry; demo
card only.

---

## 1. Where customers pay today (survey)

All three customer payments are checked with the **account password** ("the card PIN is your login password").

| Payment | Endpoint | Service / file | How the customer is verified | Money that moves | Double-charge guard |
|---|---|---|---|---|---|
| Reservation deposit | `POST /store/reservations` | `services/reservation_service.create_reservation` (route `api/routes/store/reservations.py`) | `verify_password` → 401 "Incorrect password" | Debit wallet: deposit (10% of price, `txn_type` "Reservation Deposit"); stock −1 | `bank_transactions.idempotency_key` (unique) replays the same reservation |
| Car purchase (wallet checkout) | `POST /store/purchases` | `services/purchase_service.purchase` (route `api/routes/store/purchases.py`) | `verify_password` → 403 "Incorrect password" | Debit wallet: price − deposit − trade-in credit ("Vehicle Purchase"); sale created, deal moves on | `sales.checkout_key` (unique per customer) replays the same sale |
| Service booking fee | `POST /store/service-bookings` | `services/service_booking_service.create_service_booking` (route `api/routes/store/service_bookings.py`) | `verify_password` → 401 "Incorrect password" | Debit wallet: booking fee ("Service Booking Fee") | `bank_transactions.idempotency_key` replays the same booking |

Other money movements, none of which ask the customer for anything today:

| Movement | Endpoint | Who acts | Direction |
|---|---|---|---|
| Wallet top-up (demo funds, $100–$50,000, 5 per 24 h) | `POST /store/bank/top-up` (`bank_service.top_up`) | Customer (session only) | Credit |
| Reservation / service cancellation refunds | `POST /store/reservations/{id}/cancel`, `POST /store/service-bookings/{id}/cancel` | Customer (session only) | Credit |
| Sale cancellation refund (80%) | `POST /sales/{id}/refund` (staff) | Manager | Credit |
| Trade-in payout, opening balance, staff-recorded cash/finance payments | staff routes | Staff | Credit / no wallet debit |
| Test drives | `POST /store/test-drives` | Customer | No money |

Storefront screens that ask for the password today: `components/payment/CheckoutModal.jsx` (reservation),
`pages/account/PurchaseCheckout.jsx` (purchase), `pages/account/NewServiceBookingPage.jsx` step 5 (service fee);
each shows `components/payment/PinHint.jsx`. `api/sessionExpiry.js` marks those calls `passwordCheck` so a 401 is not
treated as an expired session.

## 2. The current "card", flip button, wallet and bank code

- **Tables:** `bank_accounts` (one per customer: `account_number` "AE"+10 digits, unique; `card_last4` — 4 random
  digits, display only, not unique; `balance`), `bank_transactions` (ledger with `idempotency_key`). There is **no card
  table**: the "card" is a picture drawn from `bank_accounts`.
- **Backend:** `services/customer_accounts._open_demo_bank_account` creates the wallet and the random `card_last4`
  (called by `open_customer_account`, used by sign-up and by staff-created customers). `GET /store/bank` returns
  `card_last4`; `GET /store/bank/sensitive` returns the full account number and a **hard-coded `demo_cvv: "123"`**.
  `bank_service.debit` locks the wallet row (`FOR UPDATE`) and writes the ledger row.
- **Storefront:** `components/payment/BankCard.jsx` — full variant flips with a **separate "Flip card to see CVV and
  PIN" button** (rotateY, no reduced-motion handling, old token names such as `card-front`, `accent-blue`); the back
  says "PIN: your AutoEdge login password". Compact variant = balance line in payment forms. Used on
  `pages/account/BankPage.jsx` (with the sensitive call) and the service booking payment step.
- **Staff portal:** shows no card data today.
- **Local data:** 23 customers, 18 wallets; 5 customers (older, staff-entered, no login) have no wallet.

## 3. Design

### 3.1 Table `customer_cards`

| Column | Type | Rules |
|---|---|---|
| `card_id` | integer PK | |
| `customer_id` | integer NOT NULL | FK `customers.customer_id` ON DELETE CASCADE; **unique** (`uq_customer_cards_customer`) → exactly one card per customer |
| `card_number` | varchar(16) NOT NULL | **unique** (`uq_customer_cards_number`); `CHECK (card_number ~ '^[0-9]{16}$')`; Luhn-valid (checked in code and tests) |
| `expiry_month` | smallint NOT NULL | `CHECK (expiry_month BETWEEN 1 AND 12)` |
| `expiry_year` | smallint NOT NULL | `CHECK (expiry_year BETWEEN 2020 AND 2100)` |
| `status` | varchar(10) NOT NULL default 'Active' | `CHECK (status IN ('Active','Frozen'))` |
| `issued_at` | timestamp NOT NULL | UTC |
| `frozen_at` | timestamp NULL | set when frozen, cleared on unfreeze |
| `failed_cvv_count` | smallint NOT NULL default 0 | `CHECK (failed_cvv_count >= 0)` |
| `failed_window_start` | timestamp NULL | start of the current 15-minute window |
| `locked_until` | timestamp NULL | card payments paused until then |

- No CVV column, ever. The holder name is read live from `customers.full_name` (a name change shows on the card).
- "Expired" is derived from the expiry (valid through the last day of the expiry month), so `status` stays
  Active/Frozen as the owner asked.
- `bank_accounts.card_last4` is left in place (additive migration) but stops being shown; the API takes the last 4
  from the card. New wallets store the card's last 4 there for consistency.

### 3.2 Card number

16 digits = issuer prefix **`990001`** + 9 random digits (`secrets`) + Luhn check digit. Major industry identifier 9
is "national use" in ISO/IEC 7812 and is **not** a Visa (4), Mastercard (51–55, 2221–2720), Amex (34/37), Discover
(6011/64/65), JCB (35), UnionPay (62) or Diners (30/36/38) range, so it can never be mistaken for a real card.
Shown grouped `9900 01xx xxxx xxxx`. Uniqueness: the unique index is the guarantee; generation retries (up to 10)
on a clash.

### 3.3 Expiry

Issue month + 60 months (5 years), so no card expires during the demo.

### 3.4 CVV

`cvv = int(HMAC-SHA256(key=CARD_CVV_SECRET, msg=f"{card_id}:{expiry_year:04d}-{expiry_month:02d}").hexdigest(), 16) % 1000`,
zero-padded to 3 digits. Deterministic, so it never needs storing. Compared with `hmac.compare_digest`. The input
field is a `SecretStr` with `^[0-9]{3}$`, so it never shows in reprs, validation errors or logs; no log line includes
it (tested with `caplog`).

- **Secret:** new env var `CARD_CVV_SECRET` (at least 32 characters). Missing or too short → **fail closed**: every
  card payment answers 503 "Card payments are unavailable right now. Please try again later." and the card back
  shows "CVV unavailable"; there is **no fallback** value. The rest of the site keeps working.
- Rotating the secret changes every CVV (documented; no migration needed).
- The owner's `GET /store/card` returns the CVV so the card back can show it (owner decision).

### 3.5 Failed attempts and lockout

- A wrong CVV increments `failed_cvv_count` inside a 15-minute window (`failed_window_start`); the 5th wrong CVV in
  the window sets `locked_until = now + 15 min` and resets the count. A correct CVV resets the count.
- While locked, every card payment is refused **before** the CVV is checked: 423 with
  `{"code": "card_locked", "minutes_left": N, "message": "Too many attempts. Card payments are paused for N minutes."}`.
- A wrong CVV answers 402 with the generic "Card payment declined. Check your card details and try again." (never
  says which detail was wrong).
- **A decline is committed before its error is returned.** Authorisation runs first in the payment (before any other
  lock or write) with the card row locked `FOR UPDATE`; on a decline the counter, the lock and the "payment declined"
  notification are committed, then the error is raised, so the payment's rollback can never erase a failed attempt
  and two parallel attempts cannot both slip under the limit. On success the card lock is held until the payment
  commits (one card payment at a time per customer).

### 3.6 Frozen and expired cards

- Frozen: 409 "This card is frozen. Unfreeze it on your Bank page to pay." (CVV not checked, no attempt counted).
- Expired: 409 "This card has expired." (cannot happen within 5 years; covered by a test with a back-dated card).
- Freeze/unfreeze is the customer's own action on the Bank page (`POST /store/card/freeze`, `/unfreeze`); both are
  idempotent and notify the customer.

### 3.7 Idempotency and atomic wallet update (kept, then tested harder)

- The existing per-flow keys stay: a repeated request with the same key returns the first result and charges
  nothing. The replay check runs before card authorisation, so a double click is neither charged nor counted as a
  second attempt.
- Lock order stays vehicle → … → wallet last; `bank_service.debit` keeps `SELECT … FOR UPDATE` on the wallet row and
  writes the ledger row in the same transaction as the reservation / sale / booking.
- New tests: two concurrent submissions with the same key → one charge; two different payments racing on one wallet
  → balance never negative, ledger matches balance.

### 3.8 Endpoints

| Endpoint | Who | Returns |
|---|---|---|
| `GET /store/card` | customer (own) | number (full), grouped number, holder, expiry `MM/YY`, status, expired flag, CVV (or null + reason when the secret is missing), `locked_minutes_left` |
| `POST /store/card/freeze`, `POST /store/card/unfreeze` | customer (own) | the card (without CVV) |
| Payment endpoints (3) | customer | request field `password` → `cvv` |
| Staff customer detail | staff | `card_last4` and status only ("Card •••• 1234 · Active"); never the full number or CVV |

`GET /store/bank/sensitive` loses the hard-coded `demo_cvv` (account number only).

### 3.9 Notifications (catalogue + email)

New events in `customer_events.EVENTS`, all through `notify_event` (so each also queues an email with the shared
notice layout), added to the guard tests:

| Event | When | Link |
|---|---|---|
| `card_frozen` | customer freezes the card | `/account/bank#card` |
| `card_unfrozen` | customer unfreezes it | `/account/bank#card` |
| `card_payment_authorised` | a card payment is charged (amount, what for); **in-app only, no email** (owner) | `/account/bank` |
| `card_payment_declined` | wrong CVV, card locked (sent once when the lock starts), frozen or expired | `/account/bank#card` |

Not sent for a replayed double click or for insufficient funds (that already shows in the form). **One email per
payment (owner):** the reservation, purchase and service confirmation emails carry a "Paid with: AutoEdge Demo Bank
card •••• 1234, authorised with its CVV" row; `Event.email=False` keeps "payment authorised" in-app only.

### 3.10 Migration `0018_customer_cards` (additive, reversible, one transaction)

1. Create `customer_cards` with the constraints and unique indexes above.
2. Backfill: for every customer without a card, insert a card with a fresh Luhn-valid number using
   `INSERT … ON CONFLICT DO NOTHING RETURNING`, retrying a clash up to 10 times; re-running is a no-op.
3. Downgrade: drop `customer_cards` (nothing else is touched, so downgrade fully restores 0017).
- Tested locally: upgrade, downgrade, re-upgrade, and upgrade on a copy of the local demo database.
- App side: sign-up and staff "new customer" create the card with the wallet; `GET /store/card` and the payment
  path also create a missing card (covers customers created by the old code between the migration and the deploy).

## 4. What uses the CVV and what keeps the password

| Uses the card CVV | Keeps the password |
|---|---|
| Reservation deposit | Log in |
| Car purchase (wallet) | Change password (current password) |
| Service booking fee | Password reset / set-up links (unchanged) |
| | Any future sensitive account change |

Not card payments, so no CVV: top-up (demo money added, not spent), refunds and cancellations (money back), staff
actions. Test drives are free.

## 5. Docs and checks that change

- **ERD docs** (`docs/ERD/`): add `customer_cards` to `schema.sql`, `ENTITY_SHEETS.md`, `RELATIONSHIPS.md`
  (customers 1–1 customer_cards), `DATA_DICTIONARY.md` (demo card, CVV, lockout), `BUSINESS_RULES.md` (one card per
  customer, 5 wrong CVVs in 15 min → 15-min pause, frozen/expired refuse payments, CVV never stored), `NOTES.md`
  (`bank_accounts.card_last4` is legacy).
- **`scripts/post_migration_check.py`:** head → `0018_customer_cards`; new checks: table exists; every customer has
  exactly one card; card numbers unique and 16 digits; no card without a customer.
- HANDOFF (deploy order), DECISIONS, DEMO.md ("PIN = password" text goes), NOTIFICATIONS_AUDIT (4 events).

## 6. Frontend plan (phase 1)

- Kit component `DemoCard` in `packages/ui-kit` (synced), tokens only. Front: chip, "AutoEdge Demo Bank", grouped
  number, holder, expiry. Back: magnetic stripe, CVV box, "Demo card, no real money". The whole card is a button:
  click, Enter or Space flips it (`aria-pressed`, a live region announces "Card back, CVV shown" / "Card front");
  CSS 3D rotate, crossfade under `prefers-reduced-motion`. The old flip button and PIN text go.
- Payment modals (reservation, purchase, service fee): the card (compact) + a CVV input (3 digits, numeric keypad,
  `autocomplete="off"`, hidden by default with a show toggle); messages for declined, locked (minutes left), frozen,
  expired, service unavailable; loading and success states; 390px layout.
- Bank page: the card with Freeze / Unfreeze.

## 7. Deploy order (for HANDOFF)

1. Set `CARD_CVV_SECRET` in Railway (32+ random characters; never committed or printed).
2. Create a Neon backup branch.
3. Run `alembic upgrade head` on the **primary** branch with the **direct** (non-pooled) connection string.
4. Run `scripts/post_migration_check.py`.
5. Only then merge and push (Railway and Vercel deploy the code; old frontend and new backend must not be mixed for
   long because the payment field changes from `password` to `cvv`).

## 8. Open points for the owner

1. **Security trade-off (please confirm):** the card back shows the CVV to anyone signed in as the customer, so the
   CVV proves less than the password did (a stolen session could now pay). Fine for a demo; the alternative is to
   reveal the CVV only after the password is typed once per session.
2. **Customers without a wallet** (5 locally, older staff-entered records): they get a card (one card per customer)
   but cannot pay until they have a wallet, exactly as today.
3. **"Payment authorised" emails** will arrive alongside the existing reservation / purchase / service emails (two
   emails per payment). Keep both, or make the existing confirmation carry the authorisation instead?
4. **`docs/ERD/`** is untracked by an earlier instruction: update it in place but keep it uncommitted, or commit it now?
5. Branch base: `phase1-fixes` is **not merged** into main yet (main is at panel-art, 8d442c9). `card-system` was
   started from `phase1-fixes` so it contains main plus those fixes.

## 9. Owner answers (December 2, 2026) and what was built

1. CVV shown on the card back to the signed-in customer (simple; trade-off recorded in DECISIONS.md).
2. Customers without a wallet keep a card but still cannot pay (unchanged).
3. One email per payment: "paid by card" folded into the reservation, purchase and service confirmations;
   "payment authorised" is in-app only; "payment declined", "card frozen" and "card unfrozen" send email.
4. `docs/ERD/` updated in place and left uncommitted.

Also done while building:
- Validation errors (422) never echo a CVV or password back (`main.py` strips `input` for those fields).
- A repeated idempotency key is checked before the card authorisation (a double click is not charged or counted) and
  again once the card lock is held (a parallel double submit returns the first result).
- `GET /store/bank` and the receipts take the last 4 digits from the card; `GET /store/bank/sensitive` no longer
  returns a CVV. New customers get their card with the wallet (`open_customer_account`); `GET /store/card` also
  issues a missing card.
- Frontend: kit `DemoCard` and `CvvInput` (packages/ui-kit, synced), storefront `CardPayment` (all three payment
  forms), `MyCardPanel` (Bank page, freeze / unfreeze); the old `BankCard` (flip button) and `PinHint` are removed.
  Staff customer page: "AutoEdge Demo Bank card •••• 1234" and its status only.
