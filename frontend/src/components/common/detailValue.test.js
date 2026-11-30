import { describe, expect, it } from "vitest";
import { detailValue } from "./detailValue";

describe("detailValue", () => {
  it("shows an em dash for every empty value", () => {
    expect(detailValue(null)).toBe("—");
    expect(detailValue(undefined)).toBe("—");
    expect(detailValue("")).toBe("—");
    expect(detailValue("   ")).toBe("—");
    expect(detailValue(NaN)).toBe("—");
  });

  it("keeps real values, including zero", () => {
    expect(detailValue("Petrol")).toBe("Petrol");
    expect(detailValue(0)).toBe(0);
  });
});
