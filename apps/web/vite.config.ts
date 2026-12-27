import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const headers = {
  // Cross-origin isolation: lets a WebAssembly engine use SharedArrayBuffer. A production host must
  // send the same headers.
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};

export default defineConfig({
  plugins: [react()],
  server: { headers },
  preview: { headers },
  worker: { format: "es" },
  test: {
    environment: "jsdom",
    // e2e/ holds the Playwright tests (pnpm e2e).
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test/setup.ts"],
  },
});
