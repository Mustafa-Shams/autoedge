/** Showroom test drive slots, Karachi time (backend test_drive_service.VALID_SLOTS: 9 AM to 5 PM, on the hour). */
export const TIME_SLOTS = Array.from({ length: 9 }, (_, i) => `${String(9 + i).padStart(2, "0")}:00`);
export const slotLabel = (slot) => {
  const hour = Number(slot.slice(0, 2));
  return `${hour % 12 || 12}:${slot.slice(3, 5)} ${hour < 12 ? "AM" : "PM"}`;
};
