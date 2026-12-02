# Card styling v2 screenshots (branch `card-styling-v2`)

`before/` = branch base `card-styling` (d9b2916, the rejected v1), `after/` = this branch; widths 1280 and 390. Bank
page (full card) and the reservation payment form (compact card). Local API on a throwaway, migrated copy of the local
demo database (dropped afterwards); frozen and expired were set on that copy only.

The artwork is the owner-approved mock-up drawn exactly: each face is one SVG in a 300 × 189 viewBox (the compact card
is the same artwork, scaled). Band, green line and white line on the RIGHT of both faces; text drawn above the band.

| File | Shows |
|---|---|
| `card-front`, `card-back` | Active card, both faces |
| `card-frozen`, `card-frozen-back` | Slate base, grey band, lines and chip, "Frozen" label with snowflake (beside the chip; above the bottom text on the back) |
| `card-expired`, `card-expired-back` | Muted band and chip, "Expired" label |
| `payment-modal`, `payment-modal-back` (after) | Compact card in the reservation payment form |
| `card-reduced-motion-front/back.390` (after) | prefers-reduced-motion: crossfade, both faces opaque |

## Contrast (checks.json, 107 text boxes, measured in Chrome)

Method: all card text and the thin white line hidden (the owner accepts the white line crossing glyphs), each text box
compared with its worst pixel. 65 boxes are at 4.5:1 or more. Below 4.5:1, for reasons other than the white line
(reported to the owner, not changed):

| Text | Face / state | Ratio | Cause |
|---|---|---|---|
| "AE" monogram | front, all states | 1.24–1.43 | 14% opacity by design (decorative watermark) |
| Card number, expiry "12/31" | front, active | 3.85 | white over the **green line** (white on brand green is 3.9:1) |
| "VALID THRU" | front, active / frozen | 2.30 / 2.98 | 60% white crossing the green line and band |
| "DEMO CARD, NO REAL MONEY" | back, active / frozen | 3.00 / 3.98 | 80% white over the green line |
| "AUTOEDGE DEMO BANK" | back, active / expired / frozen | 3.88–3.92 / 3.88–3.91 / 3.05–3.10 | 50% white on the base (not over the band) |

Everything else passes (lowest passing: 4.59).
