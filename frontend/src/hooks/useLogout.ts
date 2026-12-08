"use client";

// ログアウト(「機能設計: 登録とログイン」の 3.6、画面の共通仕様の 3.9)。
// 処理は 1 つにまとめ、成功の後に移る先を引数で受ける。移る先を渡すのは、招待の確認の画面だけである
import { useMutation } from "@tanstack/react-query";
import { logoutUser } from "@/api/auth";
import { showsRequestId } from "@/domain/apiErrorPolicy";
import { toApiFailure } from "@/hooks/apiFailure";
import { forgetCurrentBook } from "@/hooks/currentBookStorage";
import { useToast } from "@/hooks/useToast";

export type Logout = {
  logout: (destination?: string) => void;
  isLoggingOut: boolean;
};

export function useLogout(): Logout {
  const toast = useToast();
  const mutation = useMutation({
    mutationFn: logoutUser,
    // 401 と UNAUTHENTICATED は、成功と同じに扱う。セッションはすでにないので、利用者の望みはかなっている
    onError: (error, destination: string | undefined) => {
      const failure = toApiFailure(error);
      if (failure.status === 401 && failure.code === "UNAUTHENTICATED") {
        leave(destination);
        return;
      }
      // 失敗のときは、ログインしていない表示へ切り替えない。クッキーは画面から消せず、セッションが残っているためである
      toast.showError(
        "ログアウトできませんでした。しばらくしてから、もう一度お試しください。",
        showsRequestId(failure.code) ? failure.requestId : null,
      );
    },
    onSuccess: (_data, destination) => leave(destination),
  });
  return {
    logout: (destination) => {
      if (!mutation.isPending) mutation.mutate(destination);
    },
    isLoggingOut: mutation.isPending,
  };
}

/**
 * 今開いているレシピ帳の記録を消し、画面を読み込み直して移る。
 * 読み込み直すのは、取得して持っている内容を、取りこぼしなくすべて捨てるためである。
 * 画面の中で状態だけを「ログインしていない」に変えると、会員の画面の枠が先にログインの画面へ移してしまう
 */
function leave(destination = "/"): void {
  forgetCurrentBook();
  window.location.assign(destination);
}
