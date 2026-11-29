/*
 * Staff form validation (Phase 9c fixes). Same rules and messages as the browser checks and the server used before;
 * shown inline under each field instead of the browser's bubble. Returns { field: message } (empty when valid).
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_RULE = "Use at least eight characters, including a letter and a number.";

export function passwordErrors(password, confirm, names = { password: "password", confirm: "confirm_password" }) {
  const errors = {};
  if (!password) errors[names.password] = "Enter a password.";
  else if (password.length < 8 || !/[a-z]/i.test(password) || !/[0-9]/.test(password)) errors[names.password] = PASSWORD_RULE;
  if (!confirm) errors[names.confirm] = "Confirm the password.";
  else if (password && confirm !== password) errors[names.confirm] = "Passwords do not match.";
  return errors;
}

export function validateStaffForm(form, { isNew }) {
  const errors = {};
  if (!String(form.full_name ?? "").trim()) errors.full_name = "Enter the full name.";
  if (isNew) {
    if (!String(form.email ?? "").trim()) errors.email = "Enter an email address.";
    else if (!EMAIL.test(String(form.email).trim())) errors.email = "Enter a valid email address.";
    Object.assign(errors, passwordErrors(form.password, form.confirm_password));
  }
  return errors;
}

export function validateTechnicianProfile(form) {
  const errors = {};
  if (!String(form.full_name ?? "").trim()) errors.full_name = "Enter the full name.";
  const years = form.years_experience;
  if (years === "" || years == null) errors.years_experience = "Enter the years of experience.";
  else if (Number(years) < 0 || Number(years) > 80 || !Number.isInteger(Number(years))) errors.years_experience = "Enter a whole number from 0 to 80.";
  if (form.hourly_rate !== "" && form.hourly_rate != null && Number(form.hourly_rate) < 0) errors.hourly_rate = "The hourly rate cannot be negative.";
  if (form.photo_url && !/^https?:\/\/\S+$/i.test(form.photo_url)) errors.photo_url = "Enter a full web address starting with http:// or https://.";
  return errors;
}

/** Focus the first field (in DOM order) that has an error. */
export function focusFirstError(formElement, errors) {
  if (!formElement) return;
  const field = [...formElement.querySelectorAll("[name]")].find((el) => errors[el.name]);
  field?.focus();
}
