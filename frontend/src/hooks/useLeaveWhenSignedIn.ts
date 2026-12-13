"use client";

// 登録とログインの画面で、ログインしている人を next の画面へ移す(「機能設計: 登録とログイン」の 3.4、画面の共通仕様の 3.9)。
// 開いたときにログインしていた場合と、送信に成功してログインした場合の、どちらもここで移す。
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { nextDestination } from "@/domain/nextPath";
import { useSession } from "@/hooks/useSession";

export function useLeaveWhenSignedIn(search: string, hash: string): void {
  const router = useRouter();
  const isSignedIn = useSession().status === "signedIn";
  // 履歴は置き換える。「戻る」でこの画面に戻らないようにするためである
  useEffect(() => {
    if (isSignedIn) router.replace(nextDestination(search, hash));
  }, [isSignedIn, router, search, hash]);
}
