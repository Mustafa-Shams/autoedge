/*
 * Staff list and display text (Phase 9b fixes). One wording everywhere (Vitest in listText.test.js).
 */
import { formatDisplayDate, formatDisplayTime } from "./displayDates";

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Empty-state text. `firstTime` is the text when nothing is filtered; when a search or filter is active the list
 * is empty because of it, so say so ("No customers match your search." / "No sales match this filter.").
 */
export function emptyText(things, { search = false, filter = false, firstTime } = {}) {
  if (search) return { title: `No ${things} match your search.`, message: "Try a different search, or clear it to see everything." };
  if (filter) return { title: `No ${things} match this filter.`, message: "Choose a different filter to see more." };
  return firstTime || { title: `No ${things} yet.`, message: "" };
}

/** Load error text, the same shape on every page: "Reservations could not load. Please try again." */
export function loadErrorText(things) {
  return `${cap(things)} could not load. Please try again.`;
}

/**
 * Backend-written text with a bare ISO date ("Test drive #2 · 2026-12-03") shows the date as "Dec 3, 2026"
 * (calendar day, no time-zone shift). Dates that are part of a timestamp ("2026-12-03T10:00") are left alone,
 * as is every other word.
 */
export function formatBareDatesInText(text) {
  if (typeof text !== "string") return text;
  return text.replace(/(^|[^\d-])(\d{4}-\d{2}-\d{2})(?![\dT:-])/g, (all, before, iso) => {
    const shown = formatDisplayDate(iso);
    return shown === "—" ? all : before + shown;
  });
}

/** A money input after the user leaves it: "28500" -> "28500.00", "497.5" -> "497.50"; anything else unchanged. */
export function moneyInputValue(value) {
  const text = String(value ?? "").trim();
  if (text === "" || !/^-?\d*\.?\d+$/.test(text)) return value;
  return Number(text).toFixed(2);
}

/** Star ratings need words too: "4 out of 5 stars" ("1 out of 5 stars"; "No rating" when missing). */
export function starRatingText(rating, max = 5) {
  const n = Number(rating);
  if (!rating || Number.isNaN(n)) return "No rating";
  return `${n} out of ${max} stars`;
}

/** A calendar date plus an API clock time: "Dec 3, 2026 at 9:00 AM" (either part may be missing). */
export function dateAtTime(date, time) {
  const d = date ? formatDisplayDate(date) : "—";
  if (!time) return d;
  return `${d} at ${formatDisplayTime(time)}`;
}
