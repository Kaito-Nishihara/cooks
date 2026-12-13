"use client";

// ヘッダーの右側。ログインの状態ごとに出し分ける(画面の共通仕様の 3.5「ログインの状態の出し方」)。
// 出し分けるのは、ログインの有無だけである。役割では変えない(「画面設計: 画面の一覧と遷移」の 3.4)。
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppLink } from "@/components/layout/AppLink";
import { UserMenu } from "@/components/layout/UserMenu";
import { Button } from "@/components/ui/Button";
import { buttonClassName, focusRing } from "@/components/ui/buttonStyles";
import { Skeleton } from "@/components/ui/Skeleton";
import { authPageHref } from "@/domain/authPageHref";
import { useLocationSearch } from "@/hooks/useLocationSearch";
import type { Session } from "@/hooks/useSession";

export type HeaderAccountProps = {
  session: Session;
  /** 横に並べるか(幅 820px 以上)、メニューの枠の中で縦に並べるか */
  direction: "row" | "column";
  onNavigate?: () => void;
};

const textLink = `inline-flex min-h-11 items-center px-3 font-bold hover:text-shu-deep ${focusRing}`;

export function HeaderAccount({ session, direction, onNavigate }: HeaderAccountProps): ReactNode {
  const pathname = usePathname();
  const search = useLocationSearch();
  const layout = direction === "row" ? "flex items-center gap-2" : "flex flex-col items-start gap-2";

  switch (session.status) {
    case "checking":
      // 確かめ終わった瞬間に本文がずれないよう、同じ高さと幅の骨組みを置く
      return (
        <div className={`${layout} min-h-11 w-48 justify-center`}>
          <Skeleton />
        </div>
      );
    case "signedOut":
      return (
        <div className={layout}>
          <AppLink href={authPageHref("/login", pathname, search)} className={textLink} onNavigate={onNavigate}>
            ログイン
          </AppLink>
          <AppLink href={authPageHref("/register", pathname, search)} className={buttonClassName("secondary")} onNavigate={onNavigate}>
            登録
          </AppLink>
        </div>
      );
    case "signedIn":
    case "expired":
      // api/ の仕様では displayName が必須になっていないので、型の上だけ空の文字列で補う。auth-service は必ず返す(4.2)
      return <UserMenu displayName={session.user.displayName ?? ""} direction={direction} onNavigate={onNavigate} />;
    case "unknown":
      return (
        <div className={layout}>
          <p className="text-sm">ログインの状態を確かめられません</p>
          <Button variant="subtle" onClick={session.retry}>
            もう一度
          </Button>
        </div>
      );
  }
}
