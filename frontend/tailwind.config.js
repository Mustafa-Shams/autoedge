import { aeTheme } from "./tailwind.ae-tokens.js";

/*
 * Phase 9a: the staff portal is light (theme G). The legacy colour names used by pages that are not rebuilt yet
 * (bg-*, text-*, accent-blue*, status-*) now point at the light palette, so every page is paper/ink/line/red.
 * Light "-400" text shades written for the old dark theme are darkened so they stay readable on white (>= 4.5:1).
 */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          primary:  "#F5F5F6",
          card:     "#FFFFFF",
          elevated: "#F5F5F6",
          border:   "#E6E6E6",
        },
        text: {
          primary:   "#1A1A1A",
          secondary: "#5B6470",
          muted:     "#5B6470",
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
          // Darkened for white and their own tints (all >= 5:1 on a 20% tint).
          available: "#17652F",
          reserved:  "#7A4F00",
          sold:      "#6D28D9",
          cancelled: "#A61B1B",
          scheduled: "#1F5FAD",
        },
        gray:   { 400: "#5B6470" },
        yellow: { 400: "#7A4F00" },
        amber:  { 400: "#7A4F00" },
        green:  { 400: "#17652F" },
        teal:   { 400: "#0F6B66" },
        purple: { 400: "#6D28D9" },
        blue:   { 400: "#1F5FAD" },
        red:    { 400: "#A61B1B" },
      },
      fontFamily: aeTheme.fontFamily,
      borderRadius: aeTheme.borderRadius,
      boxShadow: aeTheme.boxShadow,
      transitionTimingFunction: aeTheme.transitionTimingFunction,
    },
  },
  plugins: [],
};
