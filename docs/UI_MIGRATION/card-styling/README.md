# Card styling screenshots (branch `card-styling`)

`before/` = main (449b1a5), `after/` = this branch; widths 1280 and 390. Bank page (full card) and the reservation
payment form (compact card). Local API on a throwaway, migrated copy of the local demo database (dropped afterwards);
the frozen and expired states were set on that copy only.

| File | What it shows |
|---|---|
| `card-front`, `card-back` | Active card. Front: chip (token gold), bank, number, holder, expiry on the dark side; red band leaning like the buttons (30°) on the right with a thin green and white line; faint shield and ring watermark. Back: the same watermark and band on the left edge (same slant, not mirrored), magnetic stripe, signature strip, CVV box, "Demo card, no real money". |
| `card-frozen`, `card-frozen-back` (after) | Slate base, grey band and chip, "Frozen" label beside the chip (and on the back). |
| `card-expired` | Muted band and chip, "Expired" label. |
| `card-reduced-motion-front/back.390` (after) | prefers-reduced-motion: the sides crossfade; both faces are opaque and complete. |
| `payment-modal` | Compact card in the reservation payment form. |

Checks in Chrome (`checks.json`, 88 text boxes: front and back, active, frozen, expired, full and compact, 1280 and
390): every text against the worst pixel behind it (the lightest for light text, the darkest for dark text) is at least
5.32:1 (the lowest is the "CVV" caption on the light CVV box); no text box reaches the band or its lines on either face
(smallest gap 3px, compact card).
