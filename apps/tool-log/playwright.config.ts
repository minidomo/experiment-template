import { defineConfig, devices } from '@playwright/test';

const port = 4183;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    trace: 'retain-on-failure',
    // Playwright hides the scrollbars by default, so a test could not see the space that they take
    launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] },
  },
  webServer: { command: `vite preview --port ${port} --strictPort`, url: baseURL },
});
