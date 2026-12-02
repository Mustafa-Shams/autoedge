// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/**
 * VIN rules for both frontends, mirroring the server (backend/app/core/vin.py; docs/VIN_RULES.md).
 * Normalise first: trim, remove spaces and dashes, upper case. Valid = exactly 17 characters, letters A to Z except
 * I, O and Q, and digits 0 to 9. No check-digit test. Both sides are tested against packages/ui-kit/vin-cases.json.
 */
export const VIN_LENGTH = 17;
export const VIN_MESSAGE = 'VIN must be 17 characters: letters and numbers only (no I, O or Q).';
const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/;

/** Trim, remove spaces and dashes, upper case. null and undefined become ''. */
export function normaliseVin(raw) {
  return String(raw ?? '').replace(/[\s-]+/g, '').toUpperCase();
}

export function isValidVin(raw) {
  return VIN_PATTERN.test(normaliseVin(raw));
}

/** What a VIN field holds while typing: normalised and never longer than 17 characters. */
export function vinWhileTyping(raw) {
  return normaliseVin(raw).slice(0, VIN_LENGTH);
}
