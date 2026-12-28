import { defineConfig, devices } from "@playwright/test"

// `npm test`. The browser tests build the site and run it with a database in
// memory (tests/serve.mjs). The settings below win over .env.local, so the
// tests never touch the real database, whatever that file points at.
const PORT = 3210
const env = {
  PORT: String(PORT),
  DATABASE_URL: "postgresql://tests:tests@localhost/tests",
  DATABASE_HTTP_URL: "http://127.0.0.1:3211/sql",
  ADMIN_USERNAME: "tester",
  ADMIN_PASSWORD: "only-for-tests",
  AUTH_SECRET: "only-for-tests-only-for-tests-only-for-tests",
}

export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  // One at a time, like the one editor the site has. The tests share its cache,
  // and a page opened in one while another saves can be a save behind.
  workers: 1,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 900 },
    baseURL: `http://localhost:${PORT}`,
    // Your own Chrome on a computer, a downloaded one on GitHub.
    channel: process.env.CI ? undefined : "chrome",
    trace: process.env.CI ? "retain-on-failure" : "off",
  },
  projects: [
    { name: "unit", testDir: "tests/unit" },
    { name: "sign in", testDir: "tests/e2e", testMatch: "sign-in.setup.ts" },
    { name: "site", testDir: "tests/e2e", dependencies: ["sign in"] },
  ],
  webServer: {
    command: "node tests/serve.mjs",
    url: `http://localhost:${PORT}/admin/login`,
    env,
    timeout: 240_000,
    // Handy while writing tests: leave a server running and they start at once.
    // A server with real settings is safe too, since the sign-in here fails on it.
    reuseExistingServer: !process.env.CI,
    stdout: "pipe",
  },
})
