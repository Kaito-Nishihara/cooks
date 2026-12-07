"use client";

// どの画面にも置くヘッダー(画面の共通仕様の 3.5、「画面設計: 画面の一覧と遷移」の 3.4)。
// 幅 820px 未満では、アプリの名前と「メニュー」のボタンだけを出し、残りを縦に並べた枠にまとめる。
// レシピ帳の切り替えは、レシピ帳の機能を作るときに足す。
import { usePathname } from "next/navigation";
import { useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { AppLink } from "@/components/layout/AppLink";
import { HeaderAccount } from "@/components/layout/HeaderAccount";
import { Button } from "@/components/ui/Button";
import { focusRing } from "@/components/ui/buttonStyles";
import { useSession } from "@/hooks/useSession";

type Entry = { label: string; href: string; isCurrent: (pathname: string) => boolean };

// 入口の並びと、印を付ける画面は、決定の記録 0032 で決めた
const entries: readonly Entry[] = [
  { label: "レシピ", href: "/", isCurrent: (pathname) => pathname === "/" || pathname.startsWith("/recipes/") },
  { label: "今日の献立", href: "/menu", isCurrent: (pathname) => pathname === "/menu" },
];

const MENU_ID = "header-menu";

export function Header(): ReactNode {
  const pathname = usePathname();
  const session = useSession();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeMenu = (): void => setIsMenuOpen(false);

  // Esc キーで枠を閉じ、フォーカスを「メニュー」のボタンへ戻す(3.11)
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (event.key !== "Escape" || !isMenuOpen) return;
    closeMenu();
    menuButtonRef.current?.focus();
  };

  const entryLinks = (onNavigate?: () => void): ReactNode =>
    entries.map((entry) => {
      const isCurrent = entry.isCurrent(pathname);
      return (
        <li key={entry.href}>
          {/* 今いる場所は、色だけでなく下線と aria-current で示す */}
          <AppLink
            href={entry.href}
            aria-current={isCurrent ? "page" : undefined}
            onNavigate={onNavigate}
            className={`inline-flex min-h-11 items-center px-3 font-bold hover:text-shu-deep ${focusRing} ${
              isCurrent ? "underline decoration-2 underline-offset-8" : ""
            }`}
          >
            {entry.label}
          </AppLink>
        </li>
      );
    });

  return (
    <header className="relative border-b border-line bg-paper" onKeyDown={handleKeyDown}>
      <SkipLink />
      <div className="mx-auto flex min-h-16 w-full max-w-content items-center gap-4 px-4">
        <AppLink href="/" className={`inline-flex min-h-11 items-center font-serif text-xl font-bold ${focusRing}`} onNavigate={closeMenu}>
          おうちレシピ帖
        </AppLink>
        <nav aria-label="メイン" className="hidden md:block">
          <ul className="flex items-center gap-2">{entryLinks()}</ul>
        </nav>
        <div className="ml-auto hidden md:block">
          <HeaderAccount session={session} direction="row" />
        </div>
        <div className="ml-auto md:hidden">
          <Button
            ref={menuButtonRef}
            variant="subtle"
            aria-expanded={isMenuOpen}
            aria-controls={MENU_ID}
            onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
          >
            {isMenuOpen ? "閉じる" : "メニュー"}
          </Button>
        </div>
      </div>
      {/* 枠の中では、項目をたたまずに並べる。開く操作を 2 回重ねないためである */}
      <div id={MENU_ID} hidden={!isMenuOpen} className="border-t border-line px-4 py-4 md:hidden">
        <nav aria-label="メイン">
          <ul className="flex flex-col gap-1">{entryLinks(closeMenu)}</ul>
        </nav>
        <div className="mt-3 border-t border-line pt-3">
          <HeaderAccount session={session} direction="column" onNavigate={closeMenu} />
        </div>
      </div>
    </header>
  );
}

/** キーボードの利用者が、ヘッダーの項目を毎回たどらずに本文へ移るためのリンク。フォーカスが当たったときだけ見せる */
function SkipLink(): ReactNode {
  const moveToMain = (event: MouseEvent<HTMLAnchorElement>): void => {
    const main = document.getElementById("main");
    if (!main) return;
    // URL に #main を残さず、フォーカスだけを移す
    event.preventDefault();
    main.focus();
  };
  return (
    <a
      href="#main"
      onClick={moveToMain}
      className="sr-only rounded-full bg-ink font-bold text-white focus:not-sr-only focus:px-6 focus:absolute focus:top-2 focus:left-4 focus:z-10 focus:inline-flex focus:min-h-11 focus:items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tamago"
    >
      本文へ移動
    </a>
  );
}
