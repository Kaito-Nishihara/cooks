"use client";

// 登録とログインの画面で、ログインしている人を next の画面へ移す(「機能設計: 登録とログイン」の 3.4、画面の共通仕様の 3.9)。
// 開いたときにログインしていた場合と、送信に成功してログインした場合の、どちらもここで移す。
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { nextDestination } from "@/domain/nextPath";
import { useSession } from "@/hooks/useSession";

export function useLeaveWhenSignedIn(search: string, hash: string): void {
  const router = useRouter();
  const { status } = useSession();
  // 期限が切れた間も、ログインしているときと同じに扱う。別のアカウントへ替えるときは、画面を読み込み直して状態を捨ててから来る
  const isSignedIn = status === "signedIn" || status === "expired";
  // 履歴は置き換える。「戻る」でこの画面に戻らないようにするためである
  useEffect(() => {
    if (isSignedIn) router.replace(nextDestination(search, hash));
  }, [isSignedIn, router, search, hash]);
}
