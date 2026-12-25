import { defineConfig, devices } from '@playwright/test'

const port = 4173
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './e2e/demo',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: process.env.CI ? [['line'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-webkit', use: { ...devices['iPhone 15'] } },
  ],
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    // The demo never contacts a backend. These values only satisfy the client.
    env: {
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_demo_only',
      VITE_PHASE1_SYNC_PROTOCOL: 'true',
      VITE_PHASE2_LECTURE_LIFECYCLE: 'true',
      VITE_PHASE6_5_COMMENT_NICKNAMES: 'true',
      VITE_PHASE6_6_UX_INTEGRATION: 'true',
      VITE_PHASE7_1_CLASSROOM_EXTENSIONS: 'true',
      VITE_PHASE7_2_ACADEMIC_ANSWERS: 'true',
      VITE_PHASE7_25_AUTO_ACADEMIC_ANSWERS: 'true',
    },
  },
})
