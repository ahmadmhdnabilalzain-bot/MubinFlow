import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    /* The Arabic PDF fonts (src/pdf/engine/arabic/fontData.ts). */
    alias: { "plex-files": fileURLToPath(new URL(
      "./node_modules/@fontsource/ibm-plex-sans-arabic/files",
      import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    /* The tests were written against the bank: pin it as the default
     * company (the deployed app defaults to the broker). */
    env: { VITE_DEFAULT_COMPANY: "zarqan" },
    setupFiles: ["tests/helpers/clear-storage.ts"],
    include: ["tests/**/*.test.ts?(x)"],
  },
});
