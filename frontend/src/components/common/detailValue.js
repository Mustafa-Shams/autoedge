/** Detail rows (Phase 9a fixes): null, undefined, NaN and blank strings all show as an em dash. */
export function detailValue(value) {
  if (value == null) return "—";
  if (typeof value === "number" && Number.isNaN(value)) return "—";
  if (typeof value === "string" && value.trim() === "") return "—";
  return value;
}
