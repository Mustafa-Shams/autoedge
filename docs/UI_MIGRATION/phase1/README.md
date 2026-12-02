# Phase-1 flows screenshots (branch `phase1-flows`)

`before/` = main (ea1e518) front end, `after/` = this branch; widths 1280 and 390. Local servers and a COPY of the
local demo database (restored afterwards). Scenario data: demo1 bought a 2023 Toyota Camry ($28,500, wallet) and asked
to cancel; demo1 has no garage car, demo2 has one, demo3 two (a booking already exists for demo3's Honda Civic on
Dec 5, 2026 at 10:00).

| File | Before | After |
|---|---|---|
| `service-cards` | Plain cards, not clickable | Whole card is a link with "Book this service", hover and focus ring (first card focused) |
| `booking-empty-garage` (demo1) | "No vehicles in your garage" / "Go to My Garage" | "You don't have a car in your garage yet that can be serviced for this service." / "Add a car" (opens the garage form, returns to the booking) |
| `booking-one-car`, `booking-several-cars` (demo2, demo3) | Step 1 car list, service chosen later | Service from the link already chosen ("Service: …, Choose another service"), then car, date and slot, confirm |
| `booking-double-booking-refused` (after) | — (no rule) | Same car, same time: "This car already has a service booking at that time…", nothing charged |
| `purchase-cancellation-under-review` | "Cancellation requested" alert only | Plus the timeline: Request sent → Under review → Approved or declined → Refund issued |
| `purchase-cancellation-declined` (after) | — (no decline existed) | Timeline: Declined, refund "Not applicable", purchase stays active |
| `notifications-list` (after) | — | "Cancellation request received" (80% = $22,800.00) and "Cancellation declined" with the reason |
| `staff-sale-cancellation` | Approve button only (said 20%) | Refund $22,800.00 (80%) and fee $5,700.00 (20%) shown, approve, and "Decline cancellation and keep the sale" with a reason |
| `compare-bar-suggestions` | Bar without suggestions | "Show similar cars" expanded: cards with reason chips and "Add to compare" |
| `car-page-compare-with-similar` | Similar cars carousel only | New "Compare with similar" section above it |
| `contact-map` | Brand panel (no map) | OpenStreetMap map (greyed tiles, shield marker at Teen Talwar), "Demo location, not a real showroom", "Get directions" |
| `home-visit-us` | Dark "Map placeholder" box | The same map on the dark section; new address text |
