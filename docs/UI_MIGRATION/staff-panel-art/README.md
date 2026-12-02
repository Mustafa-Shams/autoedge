# Staff panel art (branch `staff-panel-art`)

The staff sign-in panel (frontend `AuthLayout`, used by **Sign in** and **Change your password**) was an empty night block
with the lockup at the top and "Staff portal / Car showroom management system." at the bottom. It now shows the same
brand portrait as the storefront auth pages (`frontend/public/brand/auth-panel-portrait.jpg`, a byte-for-byte copy of
`storefront/public/brand/auth-panel-portrait.jpg`, 1600 × 2000), the same way:

- decorative: `alt=""` and `aria-hidden`; real width and height; `loading="lazy"`, `decoding="async"`,
  `fetchpriority="low"`; `object-fit: cover` at `object-position: 62% 45%`, so the shield stays visible on the right;
- only requested from 1024px (a `<source media="(min-width: 1024px)">`; the `<img>` itself is a blank pixel). The panel is
  still hidden below 1024px, and at 390px the browser fetched nothing (`checks.json`);
- token-colour scrims (`night` at 80/40% over the text side, 90/60% at the top, 100/90% at the bottom) so the text stays
  readable; the night panel with its hatch texture stays underneath if the image fails;
- the `<picture>` is absolutely positioned, so it is not a flex item: the lockup stays at the top (see "For the owner").

Taken in headless Chrome against local preview builds and a throwaway copy of the demo database (dropped afterwards).

## Before / after

| Folder | Files |
|---|---|
| `before/` | `staff-login.{1280,1920,390}`, `staff-change-password.{1280,1920,390}`, `checks.json` |
| `after/` | the same six, `checks.json` (panel shown or hidden, image loaded, scrim present, files fetched) |

## Contrast (every text on the panel against the LIGHTEST pixel behind it)

Measured by hiding the panel text, screenshotting, and comparing each text colour with the lightest pixel in its box
(the 90th-percentile pixel is also listed). Both pages, at 1024×768, 1280×900, 1440×900, 1920×1080 and 2560×1440. Full
table: `contrast.json`. All pass AA.

| Text | Size | Needs | Lightest pixel (worst size) | 90th percentile (worst) |
|---|---|---|---|---|
| AUTOEDGE (lockup) | 26px | 3:1 | 16.64:1 | 17.89:1 |
| CAR SHOWROOM (lockup) | 11px | 4.5:1 | **4.51:1** (1024×768; 7.74:1 from 1280) | 6.97:1 |
| STAFF PORTAL | 12px | 4.5:1 | 5.94:1 | 6.16:1 |
| CAR SHOWROOM MANAGEMENT SYSTEM. | 30px | 3:1 | 18.41:1 | 19.42:1 |

## Survey: dark panels and blocks (read-only, `survey/`)

| Block | App | State | Image? |
|---|---|---|---|
| Sign-in panel (`AuthLayout`): Sign in, Change your password (`staff-login`, `staff-change-password` in before/after) | staff | **empty** apart from the lockup and one line | **applied** |
| Staff unknown address (`staff-not-found.1280`) | staff | redirects to Sign in, so it shows the same panel | covered by the above |
| Staff sidebar | staff | navigation (real content) | no |
| Storefront sign in, sign up, forgot and reset password (`store-login.1280`, `store-reset-password.1280`) | storefront | portrait already | already done (panel-art) |
| About brand panel (`store-about.1280`) | storefront | wide artwork already | already done |
| Home hero when no car has a photo (`store-home-hero-fallback.{1280,390}`) | storefront | headline, text and two buttons on night, faint shield on the right | **unsure: owner decides** (holds real content) |
| Home hero slide whose photo is missing (seen locally only because the demo photo host was not running) | storefront | car name, price, buttons; "Photo unavailable" | no (real content; normal photos fill it) |
| Visit sections on Home (`store-home-visit.1280`), About and Service info | storefront | address, hours, map, buttons | no |
| EMI result box, trade-in info box, checkout totals, top bar, footer | storefront | figures and text | no |
| 404 (`store-not-found.1280`), error boundaries in both apps | both | paper, not dark | no |

## For the owner

1. **Home hero fallback** (no car with a photo): it holds real content, so the artwork was not applied. Its right half
   only shows a faint shield; it could take the wide artwork behind the text if you want it.
2. **Storefront auth panel layout:** in the storefront `AuthSidePanel` the `<picture>` is a flex item, so the lockup sits
   about a third of the way down, over the shield (see `survey/store-login.1280.png`), instead of at the top. The staff
   panel avoids this (`<picture class="absolute inset-0">`). Not changed in the storefront, because that look was in
   the panel-art screenshots you accepted; say if it should move to the top there too.
