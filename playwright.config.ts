import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);
const baseURL = process.env.BASE_URL ?? `http://localhost:${PORT}`;
const bugMode = process.env.BUG_MODE ?? "";

export default defineConfig({
  testDir: "./playwright/tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Retries hide flakiness unless you measure them: the JSON report records every retry.
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 4 : undefined,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
    ["json", { outputFile: "test-results/results.json" }],
  ],
  use: {
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "api", testDir: "./playwright/tests/api", use: { baseURL } },
    { name: "ui", testDir: "./playwright/tests/ui", use: { ...devices["Desktop Chrome"], baseURL } },
    {
      // Public practice site: needs internet access, so it is not part of `npm test`.
      name: "the-internet",
      testDir: "./playwright/tests/the-internet",
      use: { ...devices["Desktop Chrome"], baseURL: process.env.THE_INTERNET_URL ?? "https://the-internet.herokuapp.com" },
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "node apps/demo-payments/src/server.ts",
        url: `${baseURL}/health`,
        reuseExistingServer: !process.env.CI && !bugMode,
        env: { PORT: String(PORT), TEST_HOOKS: "1", BUG_MODE: bugMode },
      },
});
