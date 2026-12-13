"use client";

// 登録の要求(「機能設計: 登録とログイン」の 3.2)。レシピ帳を作る要求は送らない。ヘッダーの GET /api/books の中で作られる
import { registerUser, type RegisterRequest } from "@/api/auth";
import type { ApiFailure } from "@/hooks/apiFailure";
import { useSessionStart } from "@/hooks/useSessionStart";

/** 成功なら null、失敗なら ApiFailure を返す */
export function useRegister(): (body: RegisterRequest) => Promise<ApiFailure | null> {
  return useSessionStart(registerUser);
}
