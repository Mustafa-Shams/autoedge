// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/**
 * Login return (Phase 10): where to go after signing in again. Only same-app paths are allowed ("/…" but not "//…"
 * or a URL with a scheme), and never back to the login or sign-up page. Shared by both apps (synced).
 */
export function safeNext(next, fallback) {
  if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return fallback;
  if (/^\/(login|signup|change-password)(\/|\?|$)/.test(next)) return fallback;
  return next;
}

/** "/login?expired=1&next=/customers%3Fpage%3D2" for the current page. */
export function expiredLoginUrl(location) {
  const here = (location?.pathname || '/') + (location?.search || '');
  return `/login?expired=1&next=${encodeURIComponent(here)}`;
}

export const SESSION_EXPIRED_TEXT = 'Your session has expired. Please sign in again.';
