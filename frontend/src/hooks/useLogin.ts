"use client";

// ログインの要求(「機能設計: 登録とログイン」の 3.3)。
import { loginUser, type LoginRequest } from "@/api/auth";
import type { ApiFailure } from "@/hooks/apiFailure";
import { useSessionStart } from "@/hooks/useSessionStart";

/** 成功なら null、失敗なら ApiFailure を返す */
export function useLogin(): (body: LoginRequest) => Promise<ApiFailure | null> {
  return useSessionStart(loginUser);
}
