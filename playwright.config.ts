import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3210);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"] },
      testIgnore: /admin-release\.spec\.ts/,
    },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testIgnore: /admin-release\.spec\.ts/ },
    // Releasing results covers every application in a programme, so it runs on its
    // own, after the rest (or alone with --project release --no-deps).
    {
      name: "release",
      use: { ...devices["Desktop Chrome"] },
      testMatch: /admin-release\.spec\.ts/,
      dependencies: ["desktop", "mobile"],
    },
  ],
  webServer: {
    // CI runs against the production build; locally the dev server is enough.
    command: process.env.CI ? `pnpm start -p ${port}` : `pnpm dev -p ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
