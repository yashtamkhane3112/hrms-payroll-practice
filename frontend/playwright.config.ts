import { defineConfig, devices } from '@playwright/test';

// Smoke E2E config. Expects the app running (frontend + backend), e.g.:
//   backend:  npm start            (port 4000)
//   frontend: npm run dev          (port 5173)
// Override with PLAYWRIGHT_BASE_URL when the app runs on another port.
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  reporter: 'list',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173',
    headless: true,
    viewport: { width: 1280, height: 800 },
  },
  projects: [
    // Use the installed Google Chrome (channel: 'chrome') instead of the
    // Playwright-downloaded Chromium build, which some Windows machines
    // block via Application Control policies. Remove `channel` to use the
    // bundled Chromium again (`npx playwright install chromium`).
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
  ],
});
