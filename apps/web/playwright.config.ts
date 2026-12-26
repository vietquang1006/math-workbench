/// <reference types="node" />
import { env } from "node:process";
import { defineConfig } from "@playwright/test";

const PORT = 4199;
const isCI = Boolean(env.CI);

/** Browser tests on the production build. Locally: your installed Chrome. In CI: Chromium. */
export default defineConfig({
  testDir: "e2e",
  forbidOnly: isCI,
  // The typing-speed measurement depends on the machine: run it by hand, not in CI.
  ...(isCI ? { grepInvert: /@perf/ } : {}),
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    ...(isCI ? {} : { channel: "chrome" }),
  },
  webServer: {
    command: `pnpm build && pnpm preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
});
