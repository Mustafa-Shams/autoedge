import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import preloadFonts from "./scripts/vite-preload-fonts.mjs";

export default defineConfig({
  plugins: [react(), preloadFonts()],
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
