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
