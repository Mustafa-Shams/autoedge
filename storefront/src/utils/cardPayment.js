/**
 * Card payment answers from the API (docs/CARD_SYSTEM.md) turned into what the payment forms show.
 * The server sends `detail: {code, message, minutes_left?}` for a refused card:
 *   402 declined (wrong details, generic), 423 locked (minutes left), 409 frozen / expired, 503 unavailable.
 * Returns null for any other error, so the form keeps its own handling (insufficient funds, sold out, ...).
 */
export const CVV_REQUIRED = 'Enter the 3-digit CVV from the back of your card.';

export function cardPaymentError(err) {
  const detail = err?.response?.data?.detail;
  if (!detail || typeof detail !== 'object' || Array.isArray(detail) || !detail.code) return null;
  const minutes = Number(detail.minutes_left) || 0;
  switch (detail.code) {
    case 'declined':
      return { code: 'declined', field: true, message: detail.message };
    case 'locked':
      return { code: 'locked', field: false, minutesLeft: minutes, message: lockedMessage(minutes) };
    case 'frozen':
    case 'expired':
    case 'unavailable':
      return { code: detail.code, field: false, message: detail.message };
    default:
      return null;
  }
}

export function lockedMessage(minutes) {
  return `Too many attempts. Card payments are paused for ${minutes} minute${minutes === 1 ? '' : 's'}.`;
}

/** Why the card cannot pay right now (from GET /store/card), or '' when it can. */
export function cardBlockedReason(card) {
  if (!card) return '';
  if (card.status === 'Frozen') return 'This card is frozen. Unfreeze it on your Bank page to pay.';
  if (card.expired) return 'This card has expired.';
  if (!card.cvv_available) return 'Card payments are unavailable right now. Please try again later.';
  if (card.locked_minutes_left > 0) return lockedMessage(card.locked_minutes_left);
  return '';
}

export const isCvv = (value) => /^[0-9]{3}$/.test(value || '');
