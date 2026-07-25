import { defineConfig } from "@playwright/test";

/**
 * Playwright E2E regression config for ArcVault Premium Frontend Upgrade.
 *
 * Runs against the deployed production build configured through BASE_URL.
 * or locally at http://127.0.0.1:3100). Set BASE_URL env to override.
 */
const baseURL = process.env.BASE_URL ?? "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  retries: 0,
  use: {
    baseURL,
    headless: true,
    screenshot: "only-on-failure",
    video: "off",
    trace: "off",
  },
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
    },
  ],
  reporter: [["list"]],
});
