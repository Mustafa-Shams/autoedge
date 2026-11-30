import { useLayoutEffect, useRef, useState } from "react";
import { chartSize } from "./chartSize";
import { Skeleton } from "../../ui/kit";

/*
 * ChartFrame (Phase 9a fixes): replaces recharts' ResponsiveContainer. Measures its own box after layout and on
 * resize, and renders children(size) only once the width is real. `ready` marks data-chart-ready="true" (set by
 * the chart when its entry animation ends) so screenshots and checks can wait for the finished chart.
 */
export default function ChartFrame({ height, ready, label, children }) {
  const box = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return undefined;
    // Phase 10 fixes: a momentary 0 width (page resize, full-page capture, a collapsing parent) keeps the last real
    // width, so a chart that was drawn never turns into an empty box.
    const measure = () => { const w = node.getBoundingClientRect().width; if (w > 0) setWidth(w); };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(node);
    return () => observer?.disconnect();
  }, []);
  const size = chartSize(width, height);
  return (
    <div ref={box} style={{ height }} className="w-full min-w-0" data-chart-ready={size && ready ? "true" : "false"}
      role="img" aria-label={label}>
      {size ? children(size) : <Skeleton className="h-full w-full" />}
    </div>
  );
}
