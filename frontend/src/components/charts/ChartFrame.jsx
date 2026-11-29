import { useLayoutEffect, useRef, useState } from "react";
import { chartSize } from "./chartSize";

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
    const measure = () => setWidth(node.getBoundingClientRect().width);
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(node);
    return () => observer?.disconnect();
  }, []);
  const size = chartSize(width, height);
  return (
    <div ref={box} style={{ height }} className="w-full min-w-0" data-chart-ready={size && ready ? "true" : "false"}
      role="img" aria-label={label}>
      {size && children(size)}
    </div>
  );
}
