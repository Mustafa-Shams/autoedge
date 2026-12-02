/**
 * Brand artwork for the staff sign-in panel (public/brand/auth-panel-portrait.jpg, the same file the storefront uses in
 * storefront/src/config/panelArt.js). Decorative only: shown with alt="" and aria-hidden, never instead of real text.
 * `position` is the object-position that keeps the shield in view on the right.
 */
export const PANEL_ART = {
  portrait: { src: '/brand/auth-panel-portrait.jpg', width: 1600, height: 2000, position: '62% 45%' },
};

/** Desktop only: the panel is hidden below 1024px, so phones and tablets never download the artwork. */
export const PANEL_ART_MEDIA = '(min-width: 1024px)';

/** 1x1 transparent GIF used as the <img> fallback below 1024px (nothing is fetched there). */
export const BLANK_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
