// auth-service の API を呼ぶ関数。名前は仕様の operationId と同じにする(画面の共通仕様の 4.1)。
import type { components } from "@/api/generated/auth-service";
import { request } from "@/api/client";

export type CurrentUser = components["schemas"]["UserResponse"];
export type LoginRequest = components["schemas"]["LoginRequest"];

/** 自分の情報を取る。ログインしていないときの 401 は、失敗として記録しない(4.4) */
export function getCurrentUser(signal?: AbortSignal): Promise<CurrentUser> {
  return request<CurrentUser>("GET", "/api/me", { signal, expectedStatuses: [401] });
}

/**
 * ログインする。セッションはクッキーで返る。画面に出す自分の情報は GET /api/me で取り直す。
 * 応答の利用者は、ログインし直した人が前と同じかを確かめるために使う(「機能設計: 登録とログイン」の 3.7)
 */
export function loginUser(body: LoginRequest): Promise<CurrentUser> {
  return request<CurrentUser>("POST", "/api/auth/login", { body });
}

export type RegisterRequest = components["schemas"]["RegisterRequest"];

/** 登録して、ログインした状態にする。応答の本文は使わず、GET /api/me で取り直す(ログインと同じ理由) */
export async function registerUser(body: RegisterRequest): Promise<void> {
  await request<unknown>("POST", "/api/auth/register", { body });
}

export type ChangePasswordRequest = components["schemas"]["ChangePasswordRequest"];

/** パスワードを変える。ほかの端末のセッションは auth-service が消し、この端末のセッションは残る */
export async function changePassword(body: ChangePasswordRequest): Promise<void> {
  await request<unknown>("PUT", "/api/me/password", { body });
}

/** ログアウトする。成功すると 204 が返る */
export async function logoutUser(): Promise<void> {
  await request<unknown>("POST", "/api/auth/logout");
}
