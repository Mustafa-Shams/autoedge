import { useEffect } from "react";
import { LEAVE_WARNING } from "../utils/photoUploads";

/**
 * While `active`, warns before the tab closes or reloads and before a link inside the app is followed (the staff
 * portal uses a plain BrowserRouter, so React Router's blocker is not available). Returns `confirmLeave()` for
 * buttons that navigate (Back).
 */
export default function useLeaveWarning(active) {
  useEffect(() => {
    if (!active) return undefined;
    const onBeforeUnload = (event) => { event.preventDefault(); event.returnValue = ""; };
    const onClick = (event) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link || link.target === "_blank" || event.defaultPrevented) return;
      if (!window.confirm(LEAVE_WARNING)) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [active]);
  return () => !active || window.confirm(LEAVE_WARNING);
}
