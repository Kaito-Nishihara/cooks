import { defineConfig } from "vitest/config";

// 単体テストと、lint の決まりのテスト。ブラウザのテスト(e2e/)は Playwright で走らせる
export default defineConfig({
  test: {
    include: ["src/**/*.test.{ts,tsx}", "*.test.ts"],
    // lint のテストは、設定の読み込みに時間がかかる
    testTimeout: 30_000,
  },
});
