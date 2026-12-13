// ブラウザのテストで、ログイン、登録、パスワードの変更、ログアウトの API と GET /api/me を、つながった動きとして差し替える。
// ログインか登録に成功したら、その後の GET /api/me がログインしている人を返す。
// どれかが UNAUTHENTICATED を返すか、ログアウトが 204 を返したら、その後の GET /api/me がログインしていないことを返す。
import type { Page, Request } from "@playwright/test";
import { testUser } from "./session";

export type AuthResponse = { status: number; body?: unknown; contentType?: string; delayMs?: number };

export const okLogin: AuthResponse = { status: 200, body: testUser };
export const okRegister: AuthResponse = { status: 201, body: testUser };
export const okChangePassword: AuthResponse = { status: 200, body: {} };
export const okLogout: AuthResponse = { status: 204 };

/** セッションが切れているときの応答 */
export const expired: AuthResponse = apiError(401, "UNAUTHENTICATED", "ログインが必要です。");

/**
 * 送られたログイン、登録、パスワードの変更、ログアウトの要求を、送られた順に返す。
 * 応答を並べて渡すと、呼ばれるたびに次の応答を返し、最後の応答を使い続ける
 */
export async function mockAuth(
  page: Page,
  {
    login,
    register,
    changePassword,
    logout,
    signedIn = false,
  }: {
    login?: AuthResponse | AuthResponse[];
    register?: AuthResponse;
    changePassword?: AuthResponse | AuthResponse[];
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
  // 成功の応答を返した後のログインの状態。undefined は変えないことを表す
  const routes: [string, AuthResponse | AuthResponse[], boolean | undefined][] = [
    ["**/api/auth/login", login ?? okLogin, true],
    ["**/api/auth/register", register ?? okRegister, true],
    ["**/api/me/password", changePassword ?? okChangePassword, undefined],
    ["**/api/auth/logout", logout ?? okLogout, false],
  ];
  for (const [pattern, responses, signedInAfterOk] of routes) {
    const queue = [responses].flat();
    await page.route(pattern, async (route) => {
      requests.push(route.request());
      const response = (queue.length > 1 ? queue.shift() : queue[0]) ?? { status: 500 };
      if (response.delayMs) await new Promise((resolve) => setTimeout(resolve, response.delayMs));
      if (isOk(response.status)) isSignedIn = signedInAfterOk ?? isSignedIn;
      else if (hasCode(response, "UNAUTHENTICATED")) isSignedIn = false;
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

function hasCode({ body }: AuthResponse, code: string): boolean {
  return typeof body === "object" && body !== null && "code" in body && body.code === code;
}

export function apiError(status: number, code: string, message: string, details: unknown = null): AuthResponse {
  return { status, body: { code, message, details } };
}
