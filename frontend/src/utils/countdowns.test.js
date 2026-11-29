import { describe, expect, it } from "vitest";
import { reservationExpiryLabel, taskArea, testDriveCountdown } from "./countdowns";

// A naive API value is UTC: "2026-11-29T12:00:00" is 12:00 UTC in every runner zone (Karachi and UTC).
const now = Date.UTC(2026, 10, 29, 9, 30);

describe("testDriveCountdown", () => {
  it("counts down to a naive UTC expiry with the old wording", () => {
    expect(testDriveCountdown("2026-11-29T12:00:00", now)).toBe("2h 30m left");
    expect(testDriveCountdown("2026-11-29T12:00:00Z", now)).toBe("2h 30m left");
  });

  it("says Expired once the time has passed, and nothing without a time", () => {
    expect(testDriveCountdown("2026-11-29T09:00:00", now)).toBe("Expired");
    expect(testDriveCountdown(null, now)).toBeNull();
  });
});

describe("reservationExpiryLabel", () => {
  it("keeps the old hold wording", () => {
    expect(reservationExpiryLabel("2026-12-02T09:30:00", "Active", now)).toBe("3 days left");
    expect(reservationExpiryLabel("2026-11-29T20:00:00", "Active", now)).toBe("Expiring today");
    expect(reservationExpiryLabel("2026-11-29T09:10:00", "Expired", now)).toBe("Expired just now");
    expect(reservationExpiryLabel("2026-11-29T06:00:00", "Expired", now)).toBe("Expired 3 hours ago");
    expect(reservationExpiryLabel("2026-11-27T09:00:00", "Expired", now)).toBe("Expired 2 days ago");
  });

  it("shows nothing for closed holds", () => {
    expect(reservationExpiryLabel("2026-12-02T09:30:00", "Completed", now)).toBeNull();
  });
});

describe("taskArea", () => {
  it("names the area of a Today task from its link", () => {
    expect(taskArea("/test-drives?id=4")).toBe("Test drive");
    expect(taskArea("/service-bookings?id=2")).toBe("Service booking");
    expect(taskArea("/service/7")).toBe("Workshop");
    expect(taskArea("/sales?receipt=3")).toBe("Sale");
    expect(taskArea("/somewhere")).toBe("Task");
  });
});
