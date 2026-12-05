import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

// 見つからないページ(画面設計: 画面の一覧と遷移)。ログインの状態を待たずに出す
export const metadata: Metadata = { title: "ページが見つかりません" };

export default function NotFound(): ReactNode {
  return (
    <>
      <h1 className="font-serif text-3xl font-bold">ページが見つかりません</h1>
      <p className="mt-6">お探しのページは、なくなったか、URL が誤っています。</p>
      <p className="mt-6">
        <Link href="/" className="text-shu underline">
          レシピ一覧へ
        </Link>
      </p>
    </>
  );
}
