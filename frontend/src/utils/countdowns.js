/*
 * Countdowns (Phase 9b): the same wording as before, but API times are read with parseApiDate (naive = UTC), so the
 * countdown is right in every viewer time zone.
 */
import { msUntil } from "./apiDate";

/** Test-drive request expiry: "3h 25m left" or "Expired"; null without a time. */
export function testDriveCountdown(expiresAt, now = Date.now()) {
  if (!expiresAt) return null;
  const diff = msUntil(expiresAt, now);
  if (diff == null || Number.isNaN(diff)) return null;
  if (diff <= 0) return "Expired";
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  return `${hours}h ${minutes}m left`;
}

/** Reservation hold: "Expired 3 hours ago", "Expiring today", "4 days left"; only for Active and Expired holds. */
export function reservationExpiryLabel(expiresAt, status, now = Date.now()) {
  if (!expiresAt || !["Active", "Expired"].includes(status)) return null;
  const left = msUntil(expiresAt, now);
  if (left == null || Number.isNaN(left)) return null;
  const elapsedHours = -left / 3_600_000;
  if (elapsedHours >= 0) {
    const hours = Math.floor(elapsedHours);
    if (!hours) return "Expired just now";
    if (hours < 24) return `Expired ${hours} hour${hours === 1 ? "" : "s"} ago`;
    const days = Math.floor(hours / 24);
    return `Expired ${days} day${days === 1 ? "" : "s"} ago`;
  }
  const days = Math.ceil(-elapsedHours / 24);
  return days === 1 ? "Expiring today" : `${days} days left`;
}

/** Area of a Today task, from its link ("/test-drives?id=4" -> "Test drive"). */
export function taskArea(path = "") {
  const areas = [["/test-drives", "Test drive"], ["/service-bookings", "Service booking"], ["/service", "Workshop"],
    ["/sales", "Sale"], ["/deals", "Deal"], ["/reservations", "Reservation"], ["/enquiries", "Enquiry"],
    ["/trade-ins", "Trade-in"], ["/vehicles", "Vehicle"], ["/customers", "Customer"]];
  const hit = areas.find(([prefix]) => path === prefix || path.startsWith(prefix + "/") || path.startsWith(prefix + "?"));
  return hit ? hit[1] : "Task";
}
