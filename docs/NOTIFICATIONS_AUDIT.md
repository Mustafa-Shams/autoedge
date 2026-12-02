# Customer notifications audit (branch `phase1-flows`)

Read-only survey of every state change a customer should hear about, 2026-12-01. "In-app" = a row in `notifications`
(the bell and the Notifications page). "Email" = an `email_outbox` row queued by `notify()` (sent only when an email
provider is configured; otherwise logged as Skipped). Both come from the same `notify()` call
(`backend/app/services/notify_service.py`), so they are always created together.

## Before (main e186486)

| # | Customer event | In-app | Email | Where (code) |
|---|---|---|---|---|
| 1 | Account created | yes `welcome` | yes | `services/customer_accounts.py::open_customer_account` |
| 2 | Password changed (reset link used) | yes `password_changed` | yes | `services/password_reset.py::complete_reset` |
| 3 | Reservation confirmed (deposit charged) | yes `reservation_confirmed` | yes | `services/reservation_service.py::reserve` |
| 4 | Reservation cancelled by customer or staff (90% deposit refund) | yes `reservation_cancelled` (amounts in the message) | yes | `reservation_service.py::_close_reservation` |
| 5 | Reservation expired (refund) | yes `reservation_expired` | yes | `reservation_service.py::_close_reservation` (expiry job) |
| 6 | Purchase / sale completed | yes `purchase_completed` | yes | `crud/crud_sale.py::complete_sale`, `reservation_service.py::convert_on_sale` |
| 7 | Full payment verified by staff | **no** | **no** | `api/routes/sales.py::confirm_payment` |
| 8 | Pickup date scheduled | **no** | **no** | `api/routes/sales.py::schedule_pickup` |
| 9 | Car collected (handover, VIN verified) | **no** | **no** | `api/routes/sales.py::confirm_handover` |
| 10 | Sale cancellation request received | **no** | **no** | `services/purchase_service.py::cancel_purchase` (customer path) |
| 11 | Sale cancellation approved + wallet refund | **no** (the reported gap) | **no** | `purchase_service.py::cancel_purchase` (manager path) |
| 12 | Sale cancellation declined | **not possible** (no decline action exists) | — | — |
| 13 | Test drive request received | yes `test_drive_requested` | yes | `services/test_drive_service.py::request_test_drive` |
| 14 | Test drive confirmed | yes `test_drive_confirmed` | yes | `test_drive_service.py::confirm_test_drive` |
| 15 | Test drive declined | yes `test_drive_declined` | yes | `test_drive_service.py::decline_test_drive` |
| 16 | Test drive cancelled (customer) | yes `test_drive_cancelled` | yes | `test_drive_service.py::cancel_test_drive` |
| 17 | Test drive cancelled by staff (delete) | **no** | **no** | `api/routes/test_drives.py::cancel_test_drive` → `crud_test_drive.delete_test_drive` |
| 18 | Test drive rescheduled / completed / no-show (staff edit) | **no** | **no** | `api/routes/test_drives.py::update_test_drive_detail` |
| 19 | Test drive request expired | yes `test_drive_expired` | yes | `reservation_service.py::expire_stale` |
| 20 | Service booking placed (fee charged) | yes `service_booked` | yes | `services/service_booking_service.py::book_service` |
| 21 | Service booking confirmed | yes `service_confirmed` | yes | `service_booking_service.py::confirm_booking` |
| 22 | Service work started | **no** | **no** | `crud/crud_service.py::update_job` (target "In Progress") |
| 23 | Service completed | yes `service_completed` | yes | `service_booking_service.py::complete_booking_from_job` |
| 24 | Service booking cancelled (refund) | yes `service_cancelled` | yes | `service_booking_service.py::cancel_booking` |
| 25 | Trade-in request received | **no** | **no** | `api/routes/store/trade_ins.py::create_trade_in` |
| 26 | Trade-in under review | **no** | **no** | `api/routes/trade_ins.py::update_trade_in` |
| 27 | Trade-in offer made | yes `trade_in_offer` | yes | `api/routes/trade_ins.py::update_trade_in` |
| 28 | Trade-in inspection scheduled | **no** | **no** | `services/trade_acquisition.py::apply_staff_action` (ScheduleInspection) |
| 29 | Trade-in inspection terms ready for approval | **no** | **no** | `trade_acquisition.py::apply_staff_action` (InspectionTerms) |
| 30 | Trade-in paid out / completed | **no** | **no** | `trade_acquisition.py::apply_staff_action` (AcquisitionPayment) |
| 31 | Trade-in offer expired | yes `trade_in_expired` | yes | `reservation_service.py::expire_stale` |
| 32 | Enquiry received | **no** | **no** | `api/routes/store/enquiries.py::create_enquiry` |
| 33 | Enquiry replied by staff | yes `enquiry_replied` | yes | `api/routes/enquiries.py::staff_reply` |
| 34 | Enquiry closed by staff | **no** | **no** | `api/routes/enquiries.py::update_enquiry` |
| 35 | Wallet top-up | yes `top_up` | yes | `api/routes/store/bank.py::top_up_balance` |
| 36 | Wallet refunds | reservation/service refunds: yes, inside #4, #5, #24; sale refund: **no** (#11) | same | as above |
| 37 | Restock request received | **no** | **no** | `api/routes/store/restock.py` |
| 38 | Wishlist / requested car back in stock | yes `restock_available` | yes | `services/stock_service.py::_notify_restock_requesters` |
| 39 | Review hidden or shown again by the showroom | **no** | **no** | `api/routes/reviews.py::update_review_visibility` |

Also found: `notify()` accepted any `notification_type` string, so new notifications could be added ad hoc with any
title and no link. Customer actions on their own items (closing their own enquiry, withdrawing a restock request,
cancelling their own trade-in, editing or deleting their own review) are not listed: the customer did them and sees the
result at once.

## After (branch `phase1-flows`)

All notifications go through `notify()`, which now refuses any type that is not in the catalogue
`backend/app/services/customer_events.py` (`EVENTS`: title + deep link for every type). The new events are sent with
`notify_event()`, whose wording, amounts and links live in the catalogue. Each also queues an email on the shared
layout (the generic notice template), like every other notification.

| # | Customer event | Before | After (type → deep link) |
|---|---|---|---|
| 7 | Full payment verified | none | `deal_payment_verified` → `/account/purchases#sale-{id}` (amount paid) |
| 8 | Pickup arranged | none | `deal_pickup_scheduled` → purchase (date and time, UTC) |
| 9 | Car collected | none | `deal_collected` → `/account/garage` (VIN) |
| 10 | Cancellation request received | none | `sale_cancellation_requested` → purchase ("80% of your payment, $X, returns…") |
| 11 | Cancellation approved + refund | **none** | `sale_cancellation_approved` → purchase ("80% of your payment, $X, was refunded… 20% fee of $Y"; trade-in return noted) |
| 12 | Cancellation declined | not possible | new manager action `POST /sales/{id}/decline-refund` (optional reason) → `sale_cancellation_declined` → purchase |
| 17 | Test drive cancelled by staff | none | `test_drive_cancelled` → `/account/test-drives` |
| 18 | Test drive moved / completed / no-show | none | `test_drive_rescheduled`, `test_drive_completed`, `test_drive_missed` → test drives |
| 22 | Service work started | none | `service_in_progress` → `/account/service-bookings` |
| 25 | Trade-in request received | none | `trade_in_received` → `/account/trade-ins` |
| 26 | Trade-in under review | none | `trade_in_under_review` → trade-ins |
| 28 | Inspection scheduled | none | `trade_in_inspection_scheduled` → trade-ins (date and time, UTC) |
| 29 | Inspection terms ready | none | `trade_in_terms_ready` → trade-ins (value) |
| 30 | Trade-in paid out | none | `trade_in_completed` → trade-ins (amount) |
| 32 | Enquiry received | none | `enquiry_received` → `/account/enquiries/{id}` |
| 34 | Enquiry closed by staff | none | `enquiry_closed` → the enquiry |
| 37 | Restock request received | none | `restock_requested` → `/cars/{id}` |
| 39 | Review hidden / shown again | none | `review_hidden`, `review_visible` → `/account/reviews` |

Unchanged and already present: #1–6, #13–16, #19–21, #23–24, #27, #31, #33, #35, #36 (reservation and service
refunds), #38. Repeated staff clicks (verifying the same payment, the same pickup time, the same visibility) do not
send a second notification.

**Cancellation timeline.** The customer's purchase shows "Request sent → Under review → Approved / Declined → Refund
issued" (`receipts()[].cancellation`, `components/account/CancellationTimeline.jsx`). A decline needs no new column:
the request is closed (`deals.refund_requested_at` cleared) and the `sale_cancellation_declined` notification is the
dated record of the decision. The customer may ask again; the timeline shows the latest request.

**Guards** (`backend/tests/test_notifications.py`): every type used in the code must be in the catalogue; `notify()`
refuses unknown types; every literal status/stage change in the app must be listed with the notification it sends (or
why it is silent), so a new status change fails the test until someone decides; one test per group of transitions
checks the notification, its link and its amounts.

## Refund rule verification (A5)

**Before:** `purchase_service.refund_amount()` returned **20%** of the cash and wallet payments
(`paid * Decimal("0.20")`), so the showroom kept 80%. Worked example (the existing test): a $12,000 car, $1,200 deposit
plus $10,800 from the wallet = $12,000 paid → **$2,400** back to the wallet, $9,600 kept.

**After (owner rule):** `SALE_CANCELLATION_REFUND_PERCENT = 80` (`core/config.py`, math in `services/sale_refunds.py`).
Same example → **$9,600** back, **$2,400** cancellation fee. A showroom (finance) sale with $3,000 cash paid and $9,000
lender funding → $2,400 back, $600 fee (lender funding is never refunded by the showroom). Reservation deposit refunds
(90%, `CANCELLATION_FEE_PERCENT = 10`) are a different rule and unchanged. Historical rows are not modified.

Read-only query for Neon (lists every cancelled or refunded sale, what was paid, what was refunded and the percentage):

```sql
SELECT s.sale_id, s.customer_id, s.sale_date, s.status AS sale_status, d.stage AS deal_stage, s.payment_type,
       s.sale_price, s.discount, s.trade_in_credit, s.deposit_credit, d.cash_received,
       CASE WHEN s.payment_type = 'Demo Wallet' THEN s.sale_price - s.discount - s.trade_in_credit
            ELSE COALESCE(d.cash_received, 0) + s.deposit_credit END AS refundable_paid,
       d.refund_requested_at, r.amount AS refunded_amount, r.created_at AS refunded_at,
       ROUND(100 * r.amount / NULLIF(CASE WHEN s.payment_type = 'Demo Wallet'
                                          THEN s.sale_price - s.discount - s.trade_in_credit
                                          ELSE COALESCE(d.cash_received, 0) + s.deposit_credit END, 0), 1) AS refunded_percent
FROM sales s
LEFT JOIN deals d ON d.sale_id = s.sale_id
LEFT JOIN bank_transactions r ON r.sale_id = s.sale_id AND r.txn_type = 'Refund'
WHERE s.status = 'Cancelled' OR d.stage = 'Refunded' OR d.refund_requested_at IS NOT NULL OR r.txn_id IS NOT NULL
ORDER BY s.sale_id;
```

## Card events (branch `card-system`)

| Event | When | Email | Link |
|---|---|---|---|
| `card_frozen` | Customer freezes the card (Bank page) | yes | `/account/bank#card` |
| `card_unfrozen` | Customer unfreezes it | yes | `/account/bank#card` |
| `card_payment_declined` | Wrong CVV, the lock starts (once), frozen or expired card | yes | `/account/bank#card` |
| `card_payment_authorised` | A card payment is charged (amount and what for) | **no** (in-app only, `email=False`) | `/account/bank` |

The reservation, purchase and service confirmations now say which card paid ("Paid with: AutoEdge Demo Bank card
•••• 1234, authorised with its CVV"), so each payment sends one email. Guard: `card.status=Frozen` → `card_frozen`,
`card.status=Active` → `card_unfrozen` (tests/test_notifications.py).
