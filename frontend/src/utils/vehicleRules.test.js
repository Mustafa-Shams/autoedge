import { describe, expect, it } from "vitest";
import { NEW_CAR_MILEAGE_MESSAGE, newCarMileageCheck } from "./vehicleRules";

describe("new car mileage", () => {
  it("allows a new car under 100 km and any mileage for used or certified cars", () => {
    expect(newCarMileageCheck("New", 0)).toBe(true);
    expect(newCarMileageCheck("New", 99)).toBe(true);
    expect(newCarMileageCheck("New", undefined)).toBe(true); // empty field: saved as 0
    expect(newCarMileageCheck("Used", 90000)).toBe(true);
    expect(newCarMileageCheck("Certified", 45000)).toBe(true);
  });

  it("refuses a new car with 100 km or more, with the same message as the API", () => {
    expect(newCarMileageCheck("New", 100)).toBe(NEW_CAR_MILEAGE_MESSAGE);
    expect(newCarMileageCheck("New", 90000)).toBe(NEW_CAR_MILEAGE_MESSAGE);
    expect(newCarMileageCheck(" new ", "150")).toBe(NEW_CAR_MILEAGE_MESSAGE);
    expect(NEW_CAR_MILEAGE_MESSAGE).toContain("under 100 km");
  });
});
