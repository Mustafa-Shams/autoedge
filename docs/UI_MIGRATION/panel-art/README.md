# Panel art screenshots (branch `panel-art`)

`before/` = main (1adfda5), `after/` = this branch. Widths 1280 and 390 for every changed page, plus 1920 after (shield
position check). Local dev servers, no backend needed for these pages.

| Page | Image | Before | After |
|---|---|---|---|
| Log in `/login` | `brand/auth-panel-portrait.jpg` | Night gradient, hatch, faint shield | Portrait artwork behind the panel, shield visible on the right, token scrims on the text side (left), top and bottom |
| Sign up `/signup` | `brand/auth-panel-portrait.jpg` | same | same |
| Forgot password `/forgot-password` | `brand/auth-panel-portrait.jpg` | same | same |
| Reset password `/reset-password` | `brand/auth-panel-portrait.jpg` | same | same |
| About `/about` (story panel) | `brand/panel-wide.jpg` | 4:3 brand panel with the lockup and tagline | The wide artwork whole (16:9, it already shows the shield, AUTOEDGE and "Drive your legacy"), then the page line and demo note on a night strip |

At 390 every panel is hidden (unchanged); `checks-*.json` shows no `/brand/` request at 390, the panel visible at
1280/1920, and layout shift (CLS) at or below 0.004 on every page.

Not changed (real content already, or no longer an empty panel): Contact (map), Home hero and "Visit us", About "Visit
us" band, Service call-to-action band, EMI box, Trade-in box.

Contrast, worst case (text hidden, lightest 10% of background pixels inside each text box): "Drive your legacy" 10.0:1,
page line 18.8:1, demo note 8.9:1 on the auth pages; About line 19.7:1, demo note 9.0:1 (AA needs 4.5:1).
