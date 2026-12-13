"use client";

// ログインし直す要求(「機能設計: 登録とログイン」の 3.7)。メールアドレスは、期限が切れる前の利用者のものを送る。
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { loginUser } from "@/api/auth";
import { attempt, type ApiFailure } from "@/hooks/apiFailure";
import { leaveSession } from "@/hooks/leaveSession";
import { SESSION_QUERY_KEY } from "@/hooks/sessionQueryKey";
import { useSessionExpiry } from "@/hooks/useSessionExpiry";

/** 成功なら null、失敗なら ApiFailure を返す。成功したら、待っている操作を送り直す */
export function useReLogin(): (password: string) => Promise<ApiFailure | null> {
  const queryClient = useQueryClient();
  const { expiredUser, resume } = useSessionExpiry();
  const mutation = useMutation({ mutationFn: loginUser });
  return (password) =>
    attempt(async () => {
      const user = await mutation.mutateAsync({ email: expiredUser?.email ?? "", password });
      if (user.id !== expiredUser?.id) {
        // 同じメールアドレスで、別の利用者が登録し直していた。前の人の入力を、この人のレシピ帳へ保存しない
        leaveSession();
        return;
      }
      // 期限が切れた間の取り直しで null になっていることがある。この後の取り直しが失敗しても、
      // 「ログインしていない」に変わって画面が移らないように、先に入れておく
      queryClient.setQueryData(SESSION_QUERY_KEY, user);
      await queryClient.refetchQueries({ queryKey: SESSION_QUERY_KEY });
      resume();
    });
}
