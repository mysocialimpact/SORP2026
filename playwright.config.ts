import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";
const impactServerTests = ['**/impact-methodology-pipeline.test.ts', '**/impact-review-extraction.test.ts', '**/mid-methodology.test.ts', '**/mid-passages.test.ts'];
export default defineConfig({
  testDir: "./tests",
  testIgnore: process.env.TEST_STATIC === 'true'
    ? [...impactServerTests, '**/site.spec.ts', '**/product-unit/**', '**/*.integration.test.ts', '**/sorp-auth-*.test.ts']
    : [...impactServerTests, '**/static.spec.ts', '**/product-unit/**', '**/*.integration.test.ts', '**/sorp-auth-*.test.ts'],
  fullyParallel: true,
  workers: 2,
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never" }], ["github"]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000",
    launchOptions: {
      executablePath:
        process.env.CHROMIUM_PATH ||
        (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
      args: ["--no-sandbox"],
    },
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 1000 },
      },
    },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
  ],
  webServer: process.env.TEST_STATIC === 'true' || process.env.PLAYWRIGHT_EXTERNAL_SERVER === 'true' ? undefined : {
    command: "npm run start",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
});
