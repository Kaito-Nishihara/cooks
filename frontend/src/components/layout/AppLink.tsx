"use client";

// アプリの中のリンク(画面の共通仕様の 3.6)。Next.js の Link を、画面から直接使わない。
// 直接使うと、自動保存の画面で、保存の前に画面を移れてしまうためである。
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { confirmNavigation, hasNavigationGuard } from "@/hooks/useNavigationGuard";

export type AppLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  /** 移ると決まったときに呼ぶ。例: ヘッダーのメニューの枠を閉じる */
  onNavigate?: () => void;
};

export function AppLink({ href, onNavigate, onClick, children, ...rest }: AppLinkProps): ReactNode {
  const router = useRouter();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    onClick?.(event);
    // 新しいタブで開くなど、ブラウザに任せる押し方では、尋ねない
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    onNavigate?.();
    if (!hasNavigationGuard()) return;
    // 尋ねる処理があるときは、Link に移らせず、「よい」と返ったときだけ移る
    event.preventDefault();
    void confirmNavigation().then((isAllowed) => {
      if (isAllowed) router.push(href);
    });
  };

  return (
    <Link {...rest} href={href} onClick={handleClick}>
      {children}
    </Link>
  );
}
