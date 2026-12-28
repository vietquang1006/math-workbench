/// <reference types="node" />
import { env } from "node:process";
import { defineConfig } from "@playwright/test";

const PORT = 4199;
const isCI = Boolean(env.CI);

/** Browser tests on the production build. Locally: your installed Chrome. In CI: Chromium. */
export default defineConfig({
  testDir: "e2e",
  forbidOnly: isCI,
  // Not in CI: the typing-speed measurement depends on the machine, and the tests with the real TeX
  // engine need a 522 MB download and a server that is not ours.
  ...(isCI ? { grepInvert: /@perf|@tex/ } : {}),
  reporter: "list",
  fullyParallel: true,
  // Each test with the real TeX engine needs about 500 MB of memory.
  workers: isCI ? 2 : 3,
  // The timing tests need a quiet computer: they run after all others, one at a time.
  projects: [
    { name: "features", testIgnore: /typing-speed/ },
    {
      name: "timing",
      testMatch: /typing-speed/,
      dependencies: ["features"],
      fullyParallel: false,
    },
  ],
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
