import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests', timeout: 45000, workers: 2, fullyParallel: true,
  use: { baseURL: 'http://127.0.0.1:4181', viewport: { width: 1000, height: 760 },
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } },
  webServer: { command: 'npm run build && npm run preview -- --port 4181 --strictPort', url: 'http://127.0.0.1:4181', reuseExistingServer: false },
});
