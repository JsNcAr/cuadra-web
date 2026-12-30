import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:4311' },
  // The three engines behind the browsers of NWR-05; Edge is Chromium.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'firefox',
      // Software rendering draws the map slowly.
      timeout: 90_000,
      expect: { timeout: 20_000 },
      // Headless Firefox has no WebGL on a machine without a graphics card, as in
      // CI, so there it runs in a window on a virtual screen (xvfb-run).
      use: {
        ...devices['Desktop Firefox'],
        headless: !process.env.CI,
        launchOptions: { firefoxUserPrefs: { 'webgl.force-enabled': true } },
      },
    },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: 'npm run preview -- --port 4311 --strictPort',
    url: 'http://localhost:4311',
    reuseExistingServer: false,
    // Invented figures, and no base map: the street map is not in git.
    env: { CUADRA_FILES_DIR: 'e2e/fixtures/files', CUADRA_BASEMAP_DIR: 'e2e/fixtures/none' },
  },
});
