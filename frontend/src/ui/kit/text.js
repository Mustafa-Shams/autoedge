// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/** "Showing 12 out of 40 cars" (clamped to the total). */
export function showingText(shown, total, noun = 'cars') {
  const safeShown = Math.max(0, Math.min(shown, total));
  return `Showing ${safeShown} out of ${total} ${noun}`;
}

/** Status of each step in a stage tracker: done, current, upcoming; `ended` marks a terminal off-path stage. */
export function stageStates(steps, current) {
  const index = steps.indexOf(current);
  return steps.map((step, i) => {
    if (index === -1) return { step, status: 'upcoming' };
    if (i < index) return { step, status: 'done' };
    if (i === index) return { step, status: 'current' };
    return { step, status: 'upcoming' };
  });
}

/** Character counter text, e.g. "12/150". Counts trimmed length when `trim` (the form validates trimmed text). */
export function countText(value, max, { trim = false } = {}) {
  const text = value ?? '';
  const length = (trim ? text.trim() : text).length;
  return max ? `${length}/${max}` : String(length);
}

/** Accessible name for a star rating value, e.g. "4 out of 5 stars", "No rating selected". */
export function ratingText(value, max = 5) {
  const n = Number(value) || 0;
  if (n < 1) return 'No rating selected';
  return `${n} out of ${max} star${max === 1 ? '' : 's'}`;
}
