# Card system screenshots (branch `card-system`)

`before/` = the branch base (d1d5021) front ends, `after/` = this branch; widths 1280 and 390. Both ran against the
new local API on a throwaway, migrated copy of the local demo database (dropped afterwards), so the "before" pages
already show the card's last 4 digits; their layout and fields are the old ones.

| File | Before | After |
|---|---|---|
| `bank-card-front` | Old card (balance on the front) with a separate "Flip card to see CVV and PIN" button | Kit DemoCard: chip, AutoEdge Demo Bank, grouped number, holder, expiry; the card itself is the button |
| `bank-card-back` | Washed-out back: hard-coded CVV, "PIN: your login password" | Magnetic stripe, CVV box, "Demo card, no real money" (flipped with the Enter key in real Chrome) |
| `bank-card-frozen` (after) | — | Frozen badge, "Unfreeze card", confirmation message |
| `reservation-modal` | "Confirm with your account password" + PIN hint | "Pay with your card": the card + CVV field (hidden, numeric, Show toggle) |
| `reservation-declined` (after) | — | Wrong CVV: generic message on the field, field cleared |
| `reservation-locked` (after) | — | 5th wrong CVV: "Too many attempts. Card payments are paused for 15 minutes." CVV disabled |
| `purchase-checkout` | Password field + PIN hint | Card + CVV |
| `service-payment` | Old-style "Pay from" box + password | New "Pay from" box + card + CVV |
| `staff-customer` | No card information | "Demo card" panel: "AutoEdge Demo Bank card •••• 1234" and status only |

Real-browser checks (headless Chrome, DevTools key events): Enter flips the card once (aria-pressed true), Space
flips it back once (false), at 1280 and 390.
