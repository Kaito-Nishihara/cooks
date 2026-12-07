"use client";

// アプリの中で画面を移る前に尋ねる処理(画面の共通仕様の 3.6)。
// 自動保存の画面が、保存を済ませてから移るために登録する(「機能設計: レシピ帳とレシピの編集」の 3.7)。
import { useEffect } from "react";

/** 移ってよいときに true を返す。保存を待つときは、済むまで返さない */
export type NavigationGuard = () => boolean | Promise<boolean>;

// 開いている画面は 1 つなので、アプリ全体で 1 つの集まりに持つ
const guards = new Set<NavigationGuard>();

/** 画面が表示されている間だけ、移る前の処理を登録する */
export function useNavigationGuard(guard: NavigationGuard | null): void {
  useEffect(() => {
    if (!guard) return;
    guards.add(guard);
    return () => {
      guards.delete(guard);
    };
  }, [guard]);
}

export function hasNavigationGuard(): boolean {
  return guards.size > 0;
}

/** 登録された処理に順に尋ね、どれか 1 つでも「だめ」と返したら false を返す */
export async function confirmNavigation(): Promise<boolean> {
  for (const guard of [...guards]) {
    if (!(await guard())) return false;
  }
  return true;
}
