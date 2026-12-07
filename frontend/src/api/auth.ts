// auth-service の API を呼ぶ関数。名前は仕様の operationId と同じにする(画面の共通仕様の 4.1)。
// ログイン、登録、ログアウトは、その画面を作るときに足す。
import type { components } from "@/api/generated/auth-service";
import { request } from "@/api/client";

export type CurrentUser = components["schemas"]["UserResponse"];

/** 自分の情報を取る。ログインしていないときの 401 は、失敗として記録しない(4.4) */
export function getCurrentUser(signal?: AbortSignal): Promise<CurrentUser> {
  return request<CurrentUser>("GET", "/api/me", { signal, expectedStatuses: [401] });
}
