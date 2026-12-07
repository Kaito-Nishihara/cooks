"use client";

// ログインの要求(「機能設計: 登録とログイン」の 3.3)。成功したら、応答を待って GET /api/me を取り直す(画面の共通仕様の 3.9)。
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { loginUser, type LoginRequest } from "@/api/auth";
import { attempt, type ApiFailure } from "@/hooks/apiFailure";
import { SESSION_QUERY_KEY } from "@/hooks/useSession";

/** 成功なら null、失敗なら ApiFailure を返す */
export function useLogin(): (body: LoginRequest) => Promise<ApiFailure | null> {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: loginUser,
    // 取り直しが終わるまで待つ。終わる前に移ると、移った先がまだログインしていない状態を見るためである
    onSuccess: () => queryClient.refetchQueries({ queryKey: SESSION_QUERY_KEY }),
  });
  return (body) => attempt(() => mutation.mutateAsync(body));
}
