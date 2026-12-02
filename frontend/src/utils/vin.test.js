// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { VIN_MESSAGE, isValidVin, normaliseVin, vinWhileTyping } from './vin';

// The same cases the backend tests (backend/tests/test_vin.py): both sides must agree on every one.
// Vitest runs from the app folder (storefront/ or frontend/); the cases live in packages/ui-kit.
const { cases } = JSON.parse(readFileSync(resolve(process.cwd(), '..', 'packages', 'ui-kit', 'vin-cases.json'), 'utf8'));

describe('VIN rule (mirrors backend/app/core/vin.py)', () => {
  it.each(cases)('$why: "$raw"', ({ raw, normalised, valid }) => {
    expect(normaliseVin(raw)).toBe(normalised);
    expect(isValidVin(raw)).toBe(valid);
  });

  it('has the agreed message', () => {
    expect(VIN_MESSAGE).toBe('VIN must be 17 characters: letters and numbers only (no I, O or Q).');
  });

  it('while typing: upper-cases, strips spaces and dashes, stops at 17', () => {
    expect(vinWhileTyping('jtd-kn3du 0a0123456789')).toBe('JTDKN3DU0A0123456');
    expect(vinWhileTyping(null)).toBe('');
  });
});
