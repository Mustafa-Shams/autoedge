# UI migration screenshots (B2, branch `email-new-ui`)

`before/` was taken before any B2 change and `after/` after all of them, on the local demo database (customer `demo1`, staff `admin`), at 1280px and 390px. Same file name = same page and width.

| Page | Result | What changed |
|---|---|---|
| `store-compare` | **changed** | Sticky label cell of rows that differ: tint now mixed from tokens, so it matches the row tint exactly (was a hand-typed #FDF7F7) |
| `store-enquiries` | **changed** | Status filter tabs: 8px corners → 4px token radius |
| `store-service-bookings` | **changed** | Status filter tabs: 8px → 4px |
| `staff-dashboard` | byte-identical | Sales chart now reads token colours (same values) |
| `staff-reviews`, `staff-vehicle-edit` | byte-identical | Star colour and image-chip radius read tokens; the chips only show for a car with several images |
| `store-bank`, `store-garage`, `store-reviews`, `store-service-new`, `store-trade-ins`, `store-trade-in-new`, `store-wishlist` | byte-identical | The 8px → 4px corners on these pages sit on parts that `demo1` has no data for (paging over one page, garage cards, review edit form, trade-in offer cards, booking summary). The class change is the same as on the tabs above |

"Byte-identical" means the PNG files are equal byte for byte, which also proves the colour-alias commit changed nothing visible.

## Round 2 (owner answers Q1–Q7)

`round2/` was taken after Q1, Q4, Q5 and Q6 on the same pages, and compared byte for byte with `after/`:

| Pages | Result | Why |
|---|---|---|
| All `*.390.png`, `store-compare.1280`, `staff-reviews.1280`, `staff-vehicle-edit.1280` | byte-identical | Q1 moved colours into tokens with the same values: nothing visible changed |
| Customer account pages at 1280 (`store-bank`, `-enquiries`, `-garage`, `-reviews`, `-service-bookings`, `-service-new`, `-trade-in-new`, `-trade-ins`, `-wishlist`) | changed | Q5: the account side menu now reads "Test drives", "Trade-ins", "Service bookings" (at 390px the menu is shown in capitals, so those shots are identical) |
| `staff-dashboard.1280` | changed by a few pixels | Only the revenue chart: its library measured the container at a slightly different moment (bar at x≈528 instead of 526). Colours and everything else are identical; not caused by Q1 |

`q7-error-page/` shows the new storefront error page (Q7) at 1280px and 390px, and the home page reached with "Back to home" at 390px. They were made with a temporary route that throws on purpose; it was removed and never committed. Checked in the same run: one h1 on the page, no technical text (the thrown message never appears), and "Back to home" clears the error state.
