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
