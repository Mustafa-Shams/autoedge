// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/** Join class names, skipping falsy values. */
export default function cx(...parts) {
  return parts.flat().filter(Boolean).join(' ');
}
