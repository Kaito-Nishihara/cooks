// ブラウザのテストで、ログイン、登録、パスワードの変更の API と GET /api/me を、つながった動きとして差し替える。
// ログインか登録に成功したら、その後の GET /api/me がログインしている人を返す。
import type { Page, Request } from "@playwright/test";
import { testUser } from "./session";

export type AuthResponse = { status: number; body?: unknown; contentType?: string; delayMs?: number };

export const okLogin: AuthResponse = { status: 200, body: testUser };
export const okRegister: AuthResponse = { status: 201, body: testUser };
export const okChangePassword: AuthResponse = { status: 200, body: {} };

/** 送られたログイン、登録、パスワードの変更の要求を、送られた順に返す */
export async function mockAuth(
  page: Page,
  {
    login,
    register,
    changePassword,
    signedIn = false,
  }: { login?: AuthResponse; register?: AuthResponse; changePassword?: AuthResponse; signedIn?: boolean },
): Promise<Request[]> {
  let isSignedIn = signedIn;
  const requests: Request[] = [];
  await page.route("**/api/me", (route) =>
    isSignedIn
      ? route.fulfill({ status: 200, json: testUser })
      : route.fulfill({ status: 401, json: { code: "UNAUTHENTICATED", message: "ログインが必要です。", details: null } }),
  );
  for (const [pattern, response] of [
    ["**/api/auth/login", login ?? okLogin],
    ["**/api/auth/register", register ?? okRegister],
    ["**/api/me/password", changePassword ?? okChangePassword],
  ] as const) {
    await page.route(pattern, async (route) => {
      requests.push(route.request());
      if (response.delayMs) await new Promise((resolve) => setTimeout(resolve, response.delayMs));
      if (response.status >= 200 && response.status < 300) isSignedIn = true;
      await route.fulfill(
        response.contentType
          ? { status: response.status, contentType: response.contentType, body: String(response.body) }
          : { status: response.status, json: response.body ?? {} },
      );
    });
  }
  return requests;
}

export function apiError(status: number, code: string, message: string, details: unknown = null): AuthResponse {
  return { status, body: { code, message, details } };
}
