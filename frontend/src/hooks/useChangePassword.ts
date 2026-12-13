"use client";

// パスワードの変更の要求(「機能設計: 登録とログイン」の 3.5)。この端末はログインしたままなので、GET /api/me は取り直さない
import { useMutation } from "@tanstack/react-query";
import { changePassword, type ChangePasswordRequest } from "@/api/auth";
import { attempt, type ApiFailure } from "@/hooks/apiFailure";
import { useSessionExpiry } from "@/hooks/useSessionExpiry";

/** 成功なら null、失敗なら ApiFailure を返す。UNAUTHENTICATED が返るのは、ログインし直さずにダイアログを閉じたときだけである */
export function useChangePassword(): (body: ChangePasswordRequest) => Promise<ApiFailure | null> {
  const { withReLogin } = useSessionExpiry();
  const mutation = useMutation({ mutationFn: (body: ChangePasswordRequest) => withReLogin(() => changePassword(body)) });
  return (body) => attempt(() => mutation.mutateAsync(body));
}
