import { defineConfig, devices } from "@playwright/test";

// 書き出した見本帳(storybook-static/)を確かめる。先に npm run build-storybook を走らせておく
const port = 4174;

export default defineConfig({
  testDir: "e2e-storybook",
  reporter: [["list"]],
  use: { baseURL: `http://127.0.0.1:${port}`, locale: "ja-JP" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `node scripts/serve-out.mjs ${port} storybook-static`,
    url: `http://127.0.0.1:${port}/index.html`,
    reuseExistingServer: false,
  },
});
