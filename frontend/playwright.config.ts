import { defineConfig } from '@playwright/test'

const BASE_URL = 'http://127.0.0.1:3000'

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: BASE_URL, trace: 'retain-on-failure' },
  webServer: process.env.E2E_SERVERS_RUNNING
    ? undefined
    : [
        {
          command: 'yarn --cwd ../backend start',
          url: 'http://127.0.0.1:4000/api/health',
          reuseExistingServer: true,
          timeout: 120_000,
        },
        { command: 'npm run start', url: BASE_URL, reuseExistingServer: true, timeout: 120_000 },
      ],
})
