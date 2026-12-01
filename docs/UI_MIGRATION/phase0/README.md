# Phase-0 polish screenshots (branch `phase0-polish`)

`before/` = main (e186486), `after/` = this branch. Local servers and the local demo database only; one car
(id 19) was in the compare selection (19 and 20 on the compare page). Widths 1280 and 390.

| File | What to look at |
|---|---|
| `home-hero-scrolled-40px` | Before: the Pause button at the top corner is cut by the sticky header. After: Pause sits in the bottom row with the slide dots, fully visible |
| `home-page-end` | Before: the compare bar shows on Home. After: no bar on Home |
| `cars-list-bar-and-scroll-top` | Bar on the cars list; the scroll-to-top button sits 24px above the bar's measured height at every width |
| `cars-list-page-end`, `car-detail-page-end`, `compare-page-end` | The page end (footer) is never covered: the spacer equals the bar's height |
| `car-detail-selected-car` | On the selected car's own page: "Choose another car to compare" instead of "1 car selected"; at 390 the price bar sits above the compare bar |
| `login`, `signup`, `forgot-password`, `reset-password` | The new AuthSidePanel at 1280 (shield + AUTOEDGE, tricolour rule, "Drive your legacy", page line); at 390 it is hidden and the form uses the full width |
| `about`, `contact` | The shield-only box (About) and the empty map placeholder (Contact) are the compact AuthSidePanel (hidden below 1024px) |
| `email-reset-button.*` | Reset email button: before upright, after slanted (desktop 640, 390, dark) |
| `email-reset-button-fallback.*` (after) | A client that ignores the border triangles: the upright button remains |

Full-page shots of About and Contact show empty bands where scroll-reveal sections were outside the viewport when
captured; that is the capture, not the page.
