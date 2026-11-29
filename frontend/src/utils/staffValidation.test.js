import { describe, expect, it } from "vitest";
import { PASSWORD_RULE, passwordErrors, validateStaffForm, validateTechnicianProfile } from "./staffValidation";

describe("staff form validation", () => {
  it("requires a name, a valid email and a strong matching password for a new account", () => {
    expect(validateStaffForm({ full_name: "", email: "", password: "", confirm_password: "" }, { isNew: true })).toEqual({
      full_name: "Enter the full name.", email: "Enter an email address.", password: "Enter a password.", confirm_password: "Confirm the password.",
    });
    expect(validateStaffForm({ full_name: "A", email: "nope", password: "abcdefgh", confirm_password: "abcdefgh" }, { isNew: true }))
      .toEqual({ email: "Enter a valid email address.", password: PASSWORD_RULE });
    expect(validateStaffForm({ full_name: "A", email: "a@b.co", password: "abcd1234", confirm_password: "abcd1235" }, { isNew: true }))
      .toEqual({ confirm_password: "Passwords do not match." });
    expect(validateStaffForm({ full_name: "A", email: "a@b.co", password: "abcd1234", confirm_password: "abcd1234" }, { isNew: true })).toEqual({});
  });

  it("checks only the name when editing", () => {
    expect(validateStaffForm({ full_name: "  " }, { isNew: false })).toEqual({ full_name: "Enter the full name." });
    expect(validateStaffForm({ full_name: "Sarah" }, { isNew: false })).toEqual({});
  });

  it("uses the same password rule for the temporary password", () => {
    expect(passwordErrors("short1", "short1")).toEqual({ password: PASSWORD_RULE });
  });

  it("validates the technician profile", () => {
    expect(validateTechnicianProfile({ full_name: "", years_experience: "", hourly_rate: "-1", photo_url: "photo.jpg" })).toEqual({
      full_name: "Enter the full name.", years_experience: "Enter the years of experience.",
      hourly_rate: "The hourly rate cannot be negative.", photo_url: "Enter a full web address starting with http:// or https://.",
    });
    expect(validateTechnicianProfile({ full_name: "Tom", years_experience: 10, hourly_rate: "", photo_url: "" })).toEqual({});
    expect(validateTechnicianProfile({ full_name: "Tom", years_experience: 81 }).years_experience).toBe("Enter a whole number from 0 to 80.");
  });
});
