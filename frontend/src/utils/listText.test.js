import { describe, expect, it } from "vitest";
import { emptyText, formatBareDatesInText, loadErrorText, moneyInputValue } from "./listText";

describe("emptyText", () => {
  it("blames the search or filter when one is active", () => {
    expect(emptyText("customers", { search: true }).title).toBe("No customers match your search.");
    expect(emptyText("sales", { filter: true }).title).toBe("No sales match this filter.");
    expect(emptyText("reservations", { search: true, filter: true }).title).toBe("No reservations match your search.");
  });

  it("uses the first-time text only when nothing is filtered", () => {
    expect(emptyText("vehicle deals").title).toBe("No vehicle deals yet.");
    const firstTime = { title: "No customers found", message: "Add your first customer to get started." };
    expect(emptyText("customers", { firstTime })).toBe(firstTime);
  });
});

describe("loadErrorText", () => {
  it("has one shape and no technical text", () => {
    expect(loadErrorText("reservations")).toBe("Reservations could not load. Please try again.");
    expect(loadErrorText("this enquiry")).toBe("This enquiry could not load. Please try again.");
  });
});

describe("formatBareDatesInText", () => {
  it("shows a bare ISO date as a calendar day in every runner zone", () => {
    expect(formatBareDatesInText("Test drive #2 · 2026-12-03")).toBe("Test drive #2 · Dec 3, 2026");
    expect(formatBareDatesInText("2026-01-01 and 2026-12-31")).toBe("Jan 1, 2026 and Dec 31, 2026");
  });

  it("leaves timestamps, other numbers and other text alone", () => {
    expect(formatBareDatesInText("Booking #3 · 09:30")).toBe("Booking #3 · 09:30");
    expect(formatBareDatesInText("At 2026-12-03T10:00:00")).toBe("At 2026-12-03T10:00:00");
    expect(formatBareDatesInText("VIN 12345-2026-12-03")).toBe("VIN 12345-2026-12-03");
    expect(formatBareDatesInText(null)).toBeNull();
  });
});

describe("moneyInputValue", () => {
  it("shows two decimals after leaving the field", () => {
    expect(moneyInputValue("28500")).toBe("28500.00");
    expect(moneyInputValue("497.5")).toBe("497.50");
    expect(moneyInputValue("12.345")).toBe("12.35");
  });

  it("leaves empty or non-numeric text as typed", () => {
    expect(moneyInputValue("")).toBe("");
    expect(moneyInputValue("abc")).toBe("abc");
  });
});

describe("Phase 9c text", () => {
  it("gives star ratings a text alternative", async () => {
    const { starRatingText } = await import("./listText");
    expect(starRatingText(4)).toBe("4 out of 5 stars");
    expect(starRatingText("1")).toBe("1 out of 5 stars");
    expect(starRatingText(null)).toBe("No rating");
  });

  it("formats booking dates and clock times without a zone shift", async () => {
    const { dateAtTime } = await import("./listText");
    expect(dateAtTime("2026-12-03", "09:00:00")).toBe("Dec 3, 2026 at 9:00 AM");
    expect(dateAtTime("2026-12-03", "17:30")).toBe("Dec 3, 2026 at 5:30 PM");
    expect(dateAtTime("2026-12-03")).toBe("Dec 3, 2026");
    expect(dateAtTime(null, null)).toBe("—");
  });

  it("uses the shared empty and error wording on the 9c lists", () => {
    expect(emptyText("trade-ins", { filter: true }).title).toBe("No trade-ins match this filter.");
    expect(emptyText("reviews", { filter: true }).title).toBe("No reviews match this filter.");
    expect(emptyText("service bookings", { filter: true }).title).toBe("No service bookings match this filter.");
    expect(emptyText("emails", { filter: true }).title).toBe("No emails match this filter.");
    expect(emptyText("workshop jobs", { filter: true }).title).toBe("No workshop jobs match this filter.");
    expect(loadErrorText("the email log")).toBe("The email log could not load. Please try again.");
    expect(loadErrorText("staff")).toBe("Staff could not load. Please try again.");
  });

  it("formats email log times in the one format (naive API times are UTC)", async () => {
    const { formatDisplayDateTime } = await import("./displayDates");
    const flat = (s) => s.replace(/\s+/g, " ");
    const zone = process.env.TZ || "UTC";
    expect(flat(formatDisplayDateTime("2026-11-28T12:31:00"))).toBe(zone === "Asia/Karachi" ? "Nov 28, 2026, 5:31 PM" : "Nov 28, 2026, 12:31 PM");
  });
});
