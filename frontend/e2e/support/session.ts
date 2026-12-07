// ブラウザのテストで、GET /api/me の応答を差し替える。
// テストのサーバーは書き出した画面だけを配り、API を持たないためである。
import type { Page } from "@playwright/test";

export const testUser = { id: "u1", email: "misaki@example.com", displayName: "みさき" };

export type SessionMock = "signedOut" | "signedIn" | "unavailable";

export async function mockSession(page: Page, state: SessionMock): Promise<void> {
  await page.route("**/api/me", (route) => {
    switch (state) {
      case "signedIn":
        return route.fulfill({ status: 200, json: testUser });
      case "signedOut":
        return route.fulfill({ status: 401, json: { code: "UNAUTHENTICATED", message: "ログインが必要です。", details: null } });
      case "unavailable":
        // 入口が自分で返す、エラーの形でない 503
        return route.fulfill({ status: 503, contentType: "text/html", body: "<html>Service Unavailable</html>" });
    }
  });
}
