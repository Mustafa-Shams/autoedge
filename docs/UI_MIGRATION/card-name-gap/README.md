# Card name gap screenshots (branch `card-name-gap`)

`before/` = main (1b21a3b), `after/` = this branch; widths 1280 and 390. The card front on the Bank page and the compact
card in the reservation payment form, for "MUSTAFA SHAMS" (demo1) and a longer name, "MUHAMMAD ABDULLAH KHAN" (demo2,
22 characters, squeezed to fit). Local API on a throwaway copy of the demo database with those names (dropped afterwards).

Change: "VALID THRU" and the expiry moved from x 130 to x 210 in the card's 300 × 189 viewBox. At that height the band and
its lines cover about x 138–206, so x 210 is the nearest dark space, just right of the thin white line. Nothing else moved.

Checks in Chrome (`checks.json`):

| Card | Name | Name → expiry gap | "VALID THRU" | Expiry | Touches band or lines |
|---|---|---|---|---|---|
| Bank page 1280 (380px card) | MUSTAFA SHAMS / long name | 106 / 111 px | 7.45:1 | 10.36:1 | no |
| Bank page 390 (358px card) | MUSTAFA SHAMS / long name | 99 / 105 px | 7.57:1 | 10.48:1 | no |
| Payment form (300px card) | MUSTAFA SHAMS / long name | 83 / 88 px | 9.16:1 | 10.48:1 | no |

Before, the expiry sat about 8 units after a squeezed name, on the green line ("VALID THRU" 3.00:1, expiry 3.85:1).
