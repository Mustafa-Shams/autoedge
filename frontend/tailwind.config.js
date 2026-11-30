import { aeTheme } from "./tailwind.ae-tokens.js";

/*
 * Phase 9a: the staff portal is light (theme G). The legacy colour names used by pages that are not rebuilt yet
 * (bg-*, text-*, accent-blue*, status-*) now point at the light palette, so every page is paper/ink/line/red.
 * Every alias reads a token from packages/ui-tokens/tokens.json (email-new-ui, UI_GAP_AUDIT Q1); no hex here.
 * Light "-400" text shades written for the old dark theme are darkened so they stay readable on white (>= 4.5:1).
 */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          primary:  "rgb(var(--ae-paper-2-rgb) / <alpha-value>)",
          card:     "rgb(var(--ae-surface-rgb) / <alpha-value>)",
          elevated: "rgb(var(--ae-paper-2-rgb) / <alpha-value>)",
          border:   "rgb(var(--ae-line-rgb) / <alpha-value>)",
        },
        text: {
          primary:   "rgb(var(--ae-ink-rgb) / <alpha-value>)",
          secondary: "rgb(var(--ae-ink-muted-rgb) / <alpha-value>)",
          muted:     "rgb(var(--ae-ink-muted-rgb) / <alpha-value>)",
        },
        ...aeTheme.colors,
        accent: {
          ...aeTheme.colors.accent,
          // Legacy names (old blue accent) now resolve to the theme red.
          blue:      "rgb(var(--ae-accent-rgb) / <alpha-value>)",
          blueHover: "rgb(var(--ae-accent-hover-rgb) / <alpha-value>)",
          "blue-strong":       "rgb(var(--ae-accent-rgb) / <alpha-value>)",
          "blue-strong-hover": "rgb(var(--ae-accent-hover-rgb) / <alpha-value>)",
        },
        status: {
          // Darkened for white and their own tints (all >= 5:1 on a 20% tint); values live in tokens.json.
          available: "rgb(var(--ae-status-available-rgb) / <alpha-value>)",
          reserved:  "rgb(var(--ae-status-reserved-rgb) / <alpha-value>)",
          sold:      "rgb(var(--ae-status-sold-rgb) / <alpha-value>)",
          cancelled: "rgb(var(--ae-status-cancelled-rgb) / <alpha-value>)",
          scheduled: "rgb(var(--ae-info-rgb) / <alpha-value>)",
        },
        gray:   { 400: "rgb(var(--ae-ink-muted-rgb) / <alpha-value>)" },
        yellow: { 400: "rgb(var(--ae-status-reserved-rgb) / <alpha-value>)" },
        amber:  { 400: "rgb(var(--ae-status-reserved-rgb) / <alpha-value>)" },
        green:  { 400: "rgb(var(--ae-status-available-rgb) / <alpha-value>)" },
        purple: { 400: "rgb(var(--ae-status-sold-rgb) / <alpha-value>)" },
        blue:   { 400: "rgb(var(--ae-info-rgb) / <alpha-value>)" },
        red:    { 400: "rgb(var(--ae-status-cancelled-rgb) / <alpha-value>)" },
      },
      fontFamily: aeTheme.fontFamily,
      borderRadius: aeTheme.borderRadius,
      boxShadow: aeTheme.boxShadow,
      transitionTimingFunction: aeTheme.transitionTimingFunction,
    },
  },
  plugins: [],
};
