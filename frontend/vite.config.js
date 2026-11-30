import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import preloadFonts from "./scripts/vite-preload-fonts.mjs";

export default defineConfig({
  // Only Inter is used above the fold until the staff portal is restyled (Phase 9); add Playfair/Cinzel then.
  plugins: [react(), preloadFonts([/inter-latin-wght-normal-[\w-]+\.woff2$/])],
  resolve: {
    alias: {
      "@": new URL("./src", import.meta.url).pathname,
    },
  },
  server: {
    port: 5173,
    // Proxy API calls to backend during local dev — avoids CORS issues
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
});
