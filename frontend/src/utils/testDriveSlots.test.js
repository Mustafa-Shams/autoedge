import { describe, expect, it } from "vitest";
import { TIME_SLOTS, slotLabel } from "./testDriveSlots";

describe("test drive slots", () => {
  it("are the showroom hours 9 AM to 5 PM on the hour", () => {
    expect(TIME_SLOTS).toEqual(["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"]);
  });
  it("read as 12-hour clock times", () => {
    expect(TIME_SLOTS.map(slotLabel)).toEqual(["9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM"]);
  });
});
