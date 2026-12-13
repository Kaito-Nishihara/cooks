"use client";

// ログインが要る画面を包む共通の枠(画面の共通仕様の 3.9「ログインが要る画面の守り方」)。
// これは表示の都合で、権限の判定ではない。データは API からしか取れず、API がログインと役割を確かめる。
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { authPageHref } from "@/domain/authPageHref";
import { useLocationHash } from "@/hooks/useLocationHash";
import { useLocationSearch } from "@/hooks/useLocationSearch";
import { useSession } from "@/hooks/useSession";

export function MemberGate({ children }: { children: ReactNode }): ReactNode {
  const router = useRouter();
  const pathname = usePathname();
  const search = useLocationSearch();
  const hash = useLocationHash();
  const session = useSession();

  // ログインしていない人は、ログインの画面へ移す。履歴は置き換え、元の画面を残さない。
  // フラグメントは next に入れず、移る先の URL にそのまま付ける。秘密の値をクエリでサーバーへ送らないためである
  const isSignedOut = session.status === "signedOut";
  useEffect(() => {
    if (isSignedOut) router.replace(authPageHref("/login", pathname, search) + hash);
  }, [isSignedOut, router, pathname, search, hash]);

  switch (session.status) {
    case "signedIn":
    // 期限が切れても描いたままにする。ログインし直すダイアログの後ろに、入力を残すためである
    case "expired":
      return children;
    case "unknown":
      // ログインの画面へは移さない。auth-service が止まっているだけの人を、ログインできない画面へ送らないためである
      return <ErrorState title="ログインの状態を確かめられませんでした" onRetry={session.retry} />;
    case "checking":
    case "signedOut":
      // 画面の中身を描かない。中身が API を呼ばないようにするためである
      return (
        <div aria-busy="true" className="flex flex-col gap-4">
          <span className="sr-only">読み込み中</span>
          <Skeleton />
          <Skeleton />
          <Skeleton shape="box" />
        </div>
      );
  }
}
