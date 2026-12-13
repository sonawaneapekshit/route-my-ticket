import { defineConfig } from '@playwright/test'

const port = 5199
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  timeout: 20_000,
  use: {
    baseURL,
    channel: 'chrome',
    launchOptions: { args: ['--no-sandbox'] },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `vite --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'ui', testMatch: 'demo.spec.ts' },
    { name: 'real', testMatch: 'real-demo.spec.ts', timeout: 120_000 },
  ],
})
