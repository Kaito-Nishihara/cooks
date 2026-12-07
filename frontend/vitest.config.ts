import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// 単体テストと、lint の決まりのテスト。ブラウザのテスト(e2e/)は Playwright で走らせる
export default defineConfig({
  resolve: {
    // tsconfig.json の paths と同じ。テストも置き場の外を @/ から読み込む
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}", "*.test.ts"],
    // lint のテストは、設定の読み込みに時間がかかる
    testTimeout: 30_000,
  },
});
