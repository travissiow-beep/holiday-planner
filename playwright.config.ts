import { defineConfig, devices } from "@playwright/test";

// Set PW_CHROME=/path/to/chrome to use an installed Chrome instead of Playwright's download.
const executablePath = process.env.PW_CHROME || undefined;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  use: { baseURL: "http://localhost:3100", launchOptions: { executablePath } },
  webServer: { command: "npm run build && npx next start -p 3100", url: "http://localhost:3100", timeout: 240_000, reuseExistingServer: true },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-360-dark", use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 780 }, colorScheme: "dark" } },
  ],
});
