"use client";

// ヘッダーの利用者のメニュー(画面の共通仕様の 3.5、「画面設計: 画面の一覧と遷移」の 3.4)。
// 表示名を押すと「レシピ帳の設定」「アカウント」「ログアウト」の順に出す。ログアウトは押し間違えても困らない項目の後ろに置く。
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { AppLink } from "@/components/layout/AppLink";
import { focusRing } from "@/components/ui/buttonStyles";
import { Spinner } from "@/components/ui/Spinner";
import { useLogout } from "@/hooks/useLogout";

const itemClassName = `flex min-h-11 w-full items-center gap-2 px-3 text-left font-bold hover:text-shu-deep ${focusRing}`;

type Entry = { label: string; href: string };

// 印を付ける画面は、決定の記録 0032 で決めた
const entries: readonly Entry[] = [
  { label: "レシピ帳の設定", href: "/book" },
  { label: "アカウント", href: "/account" },
];

/** メニューの中の項目。幅 820px 以上では開いた枠の中に、未満ではヘッダーの枠の中に、たたまずに並べる */
function UserMenuItems({ onNavigate }: { onNavigate?: () => void }): ReactNode {
  const pathname = usePathname();
  const { logout, isLoggingOut } = useLogout();
  return (
    <ul className="flex flex-col gap-1">
      {entries.map((entry) => {
        const isCurrent = pathname === entry.href;
        return (
          <li key={entry.href}>
            {/* 今いる場所は、色だけでなく下線と aria-current で示す */}
            <AppLink
              href={entry.href}
              aria-current={isCurrent ? "page" : undefined}
              onNavigate={onNavigate}
              className={`${itemClassName} ${isCurrent ? "underline decoration-2 underline-offset-8" : ""}`}
            >
              {entry.label}
            </AppLink>
          </li>
        );
      })}
      <li>
        {/* 確認のダイアログは出さない。もう一度ログインすれば元に戻る操作だからである(機能設計: 登録とログインの 3.6) */}
        <button
          type="button"
          aria-busy={isLoggingOut || undefined}
          onClick={() => logout()}
          className={`${itemClassName} aria-busy:cursor-progress`}
        >
          {isLoggingOut && <Spinner size="small" />}
          ログアウト
        </button>
      </li>
    </ul>
  );
}

export type UserMenuProps = {
  displayName: string;
  /** 開いて閉じるメニューにするか(幅 820px 以上)、ヘッダーの枠の中にたたまずに並べるか */
  direction: "row" | "column";
  onNavigate?: () => void;
};

/** 1 つのファイルに公開する部品は 1 つにする(画面の共通仕様の 3.13)。形の違いは direction で選ぶ */
export function UserMenu({ displayName, direction, onNavigate }: UserMenuProps): ReactNode {
  return direction === "row" ? (
    <UserMenuDropdown displayName={displayName} />
  ) : (
    <UserMenuList displayName={displayName} onNavigate={onNavigate} />
  );
}

/** 幅 820px 以上で出す、開いて閉じるメニュー */
function UserMenuDropdown({ displayName }: { displayName: string }): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const close = (): void => setIsOpen(false);

  // メニューの外を押したら閉じる
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent): void => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen]);

  // Esc キーで閉じ、フォーカスを表示名のボタンへ戻す(3.11)
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== "Escape" || !isOpen) return;
    event.stopPropagation();
    close();
    buttonRef.current?.focus();
  };

  // Tab キーでメニューの外へ出たら閉じる。開いたまま、ほかの要素の上に残さないためである
  const handleBlur = (event: FocusEvent<HTMLDivElement>): void => {
    if (!containerRef.current?.contains(event.relatedTarget as Node | null)) close();
  };

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleKeyDown} onBlur={handleBlur}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((current) => !current)}
        className={`inline-flex min-h-11 max-w-60 items-center gap-2 px-3 font-bold hover:text-shu-deep ${focusRing}`}
      >
        {/* 長い表示名はヘッダーを押し広げないよう、1 行に収めて省く。全体はアカウントの画面で見られる */}
        <span className="truncate">{displayName}</span>
        <span aria-hidden="true">▾</span>
      </button>
      <div
        id={panelId}
        hidden={!isOpen}
        className="absolute top-full right-0 z-10 mt-2 w-60 rounded-card border border-line bg-paper p-2 shadow-soft"
      >
        <UserMenuItems onNavigate={close} />
      </div>
    </div>
  );
}

/** 幅 820px 未満のヘッダーの枠の中に出す形。開く操作を 2 回重ねないよう、たたまずに並べる */
function UserMenuList({ displayName, onNavigate }: { displayName: string; onNavigate?: () => void }): ReactNode {
  return (
    <div className="flex w-full flex-col gap-1">
      {/* 押せる項目と見分けるため、見出しとして小さく出す */}
      <p className="px-3 text-sm font-bold text-ink-soft wrap-anywhere">{displayName}</p>
      <UserMenuItems onNavigate={onNavigate} />
    </div>
  );
}
