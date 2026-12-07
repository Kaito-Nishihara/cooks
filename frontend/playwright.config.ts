import { defineConfig, devices } from "@playwright/test";

// 書き出した out/ を、nginx と同じ返し方をする小さなサーバーで配って確かめる。
// 先に npm run build を走らせておく
const port = 4173;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  // 手元では、Windows のディレクトリをつないだコンテナで動かす。同時に多く読むと ENOMEM で読めないことがあったため、数を絞る
  workers: process.env.CI ? undefined : 4,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `node scripts/serve-out.mjs ${port}`,
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
  },
});
