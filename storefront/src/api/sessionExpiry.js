/**
 * Which 401 responses mean "your session has expired" (sign out and go to /login).
 * A 401 from a call that asks for the account password (the password change) means "wrong password": the form shows
 * its own message and the customer stays signed in. Those calls set `passwordCheck: true` in their axios config.
 * Payments no longer use the password: a refused card answers 402, 409, 423 or 503, never 401 (docs/CARD_SYSTEM.md).
 */
export function isExpiredSession(error) {
  if (error?.response?.status !== 401) return false;
  const config = error.config || {};
  if (config.passwordCheck) return false;
  return typeof config.url === 'string' && config.url.startsWith('/store/');
}

/** Axios config for calls that send the account password as a confirmation (password change). */
export const PASSWORD_CHECK = { passwordCheck: true };
