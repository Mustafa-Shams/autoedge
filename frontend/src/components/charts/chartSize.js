/*
 * Chart sizing (Phase 9a fixes). A chart is drawn only once its frame has a real width; a 0-wide first layout
 * (hidden tab, collapsed parent, measuring before layout) returns null instead of an empty SVG.
 */
export function chartSize(width, height) {
  const w = Math.floor(Number(width) || 0);
  const h = Math.floor(Number(height) || 0);
  return w > 0 && h > 0 ? { width: w, height: h } : null;
}
