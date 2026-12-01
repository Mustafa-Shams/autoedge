// Owner decision 2026-12-01: a NEW car has delivery mileage only. The API enforces the same rule
// (backend/app/schemas/vehicle.py, NEW_CAR_MAX_KM); this gives the same message in the form before saving.
export const NEW_CAR_MAX_KM = 100;
export const NEW_CAR_MILEAGE_MESSAGE =
  `A new car must have under ${NEW_CAR_MAX_KM} km. Lower the mileage, or set the condition to Used or Certified.`;

/** true when the pair is allowed, otherwise the message to show under the mileage field. */
export function newCarMileageCheck(condition, km) {
  const value = Number(km);
  if (String(condition || "").trim().toLowerCase() !== "new" || !Number.isFinite(value)) return true;
  return value < NEW_CAR_MAX_KM || NEW_CAR_MILEAGE_MESSAGE;
}
