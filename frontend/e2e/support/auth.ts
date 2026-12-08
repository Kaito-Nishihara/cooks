// ブラウザのテストで、ログインの API と GET /api/me を、つながった動きとして差し替える。
// ログインに成功したら、その後の GET /api/me がログインしている人を返す。
import type { Page, Request } from "@playwright/test";
import { testUser } from "./session";

export type LoginResponse = { status: number; body?: unknown; contentType?: string; delayMs?: number };

export const okLogin: LoginResponse = { status: 200, body: testUser };

export async function mockAuth(page: Page, { login, signedIn = false }: { login?: LoginResponse; signedIn?: boolean }): Promise<Request[]> {
  let isSignedIn = signedIn;
  const loginRequests: Request[] = [];
  await page.route("**/api/me", (route) =>
    isSignedIn
      ? route.fulfill({ status: 200, json: testUser })
      : route.fulfill({ status: 401, json: { code: "UNAUTHENTICATED", message: "ログインが必要です。", details: null } }),
  );
  await page.route("**/api/auth/login", async (route) => {
    loginRequests.push(route.request());
    const response = login ?? okLogin;
    if (response.delayMs) await new Promise((resolve) => setTimeout(resolve, response.delayMs));
    if (response.status === 200) isSignedIn = true;
    await route.fulfill(
      response.contentType
        ? { status: response.status, contentType: response.contentType, body: String(response.body) }
        : { status: response.status, json: response.body ?? {} },
    );
  });
  return loginRequests;
}

export function apiError(status: number, code: string, message: string, details: unknown = null): LoginResponse {
  return { status, body: { code, message, details } };
}
