import {defineConfig, devices} from '@playwright/test'

const publishedUrl = process.env.SMOKE_URL
const localUrl = 'http://127.0.0.1:5185/glitch-arcade/'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  workers: 1,
  timeout: 45_000,
  globalTimeout: 240_000,
  reporter: process.env.CI ? [['list'], ['html', {open: 'never'}]] : 'list',
  use: {
    baseURL: publishedUrl || localUrl,
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {name: 'desktop', use: {...devices['Desktop Chrome']}},
    {name: 'mobile', use: {...devices['Pixel 7']}},
  ],
  webServer: publishedUrl ? undefined : {
    command: 'pnpm exec vite preview --host 127.0.0.1 --port 5185 --strictPort --base /glitch-arcade/',
    url: localUrl,
  },
})
