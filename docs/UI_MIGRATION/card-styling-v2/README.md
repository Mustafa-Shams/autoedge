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
compared with its worst pixel. After the owner's opacity change (back "AUTOEDGE DEMO BANK" 50% → 65%, small labels
60% → 80%), 72 boxes are at 4.5:1 or more (`after/` and checks.json are the re-measured set).

| Text | Face / state | Ratio | Status |
|---|---|---|---|
| Back "AUTOEDGE DEMO BANK" (65%) | active / expired / frozen | 5.40–5.48 / 5.40–5.46 / 4.01–4.10 | changed; frozen still under 4.5 |
| "VALID THRU" (80%) | active / frozen / expired | 3.00 / 3.98 / 6.91 | changed; crosses the green line |
| "CARD HOLDER" (80%) | active / frozen | 11.17 / 8.65 | changed (same style) |
| "AE" monogram | all states | 1.24–1.43 | accepted: decorative watermark |
| Card number, expiry "12/31" | front, active | 3.85 | accepted: green-line crossing |
| "DEMO CARD, NO REAL MONEY" | back, active / frozen | 3.00 / 3.98 | accepted: green-line crossing |

Decisions and numbers: docs/DECISIONS.md ("Demo card artwork v2: contrast readings").
