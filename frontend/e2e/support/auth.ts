// ブラウザのテストで、ログイン、登録、パスワードの変更、ログアウトの API と GET /api/me を、つながった動きとして差し替える。
// ログインか登録に成功したら、その後の GET /api/me がログインしている人を返す。
// ログアウトが 204 か 401 を返したら、その後の GET /api/me がログインしていないことを返す。
import type { Page, Request } from "@playwright/test";
import { testUser } from "./session";

export type AuthResponse = { status: number; body?: unknown; contentType?: string; delayMs?: number };

export const okLogin: AuthResponse = { status: 200, body: testUser };
export const okRegister: AuthResponse = { status: 201, body: testUser };
export const okChangePassword: AuthResponse = { status: 200, body: {} };
export const okLogout: AuthResponse = { status: 204 };

/** 送られたログイン、登録、パスワードの変更、ログアウトの要求を、送られた順に返す */
export async function mockAuth(
  page: Page,
  {
    login,
    register,
    changePassword,
    logout,
    signedIn = false,
  }: {
    login?: AuthResponse;
    register?: AuthResponse;
    changePassword?: AuthResponse;
    logout?: AuthResponse;
    signedIn?: boolean;
  },
): Promise<Request[]> {
  let isSignedIn = signedIn;
  const requests: Request[] = [];
  await page.route("**/api/me", (route) =>
    isSignedIn
      ? route.fulfill({ status: 200, json: testUser })
      : route.fulfill({ status: 401, json: { code: "UNAUTHENTICATED", message: "ログインが必要です。", details: null } }),
  );
  const isOk = (status: number): boolean => status >= 200 && status < 300;
  // 応答を返した後のログインの状態。undefined は変えないことを表す
  const routes: [string, AuthResponse, (status: number) => boolean | undefined][] = [
    ["**/api/auth/login", login ?? okLogin, (status) => (isOk(status) ? true : undefined)],
    ["**/api/auth/register", register ?? okRegister, (status) => (isOk(status) ? true : undefined)],
    ["**/api/me/password", changePassword ?? okChangePassword, () => undefined],
    ["**/api/auth/logout", logout ?? okLogout, (status) => (isOk(status) || status === 401 ? false : undefined)],
  ];
  for (const [pattern, response, nextSignedIn] of routes) {
    await page.route(pattern, async (route) => {
      requests.push(route.request());
      if (response.delayMs) await new Promise((resolve) => setTimeout(resolve, response.delayMs));
      isSignedIn = nextSignedIn(response.status) ?? isSignedIn;
      if (response.status === 204) {
        await route.fulfill({ status: 204 });
        return;
      }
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
