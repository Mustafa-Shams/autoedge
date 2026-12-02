/**
 * Brand artwork for the dark brand panels (owner's files in public/brand/). Decorative only: shown with alt="" and
 * aria-hidden, never instead of real text. `position` is the object-position that keeps the shield in view.
 * - portrait: default background of the AuthSidePanel on sign in, sign up, forgot and reset password.
 * - wide: the compact brand panel on About. The picture already holds the shield, "AUTOEDGE" and "Drive your legacy",
 *   so that panel shows it whole (16:9) and puts only the page line under it (owner decision, panel-art).
 */
export const PANEL_ART = {
  portrait: { src: '/brand/auth-panel-portrait.jpg', width: 1600, height: 2000, position: '62% 45%' },
  wide: { src: '/brand/panel-wide.jpg', width: 2400, height: 1350, position: '50% 50%' },
};

/** Desktop only: the panels are hidden below 1024px, so phones never download the artwork. */
export const PANEL_ART_MEDIA = '(min-width: 1024px)';

/** 1x1 transparent GIF used as the <img> fallback below 1024px (nothing is fetched there). */
export const BLANK_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
