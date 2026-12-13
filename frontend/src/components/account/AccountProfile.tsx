"use client";

// アカウントの画面の、表示名とメールアドレス(「機能設計: 登録とログイン」の 3.5)。
// 値は useSession が持っているものを出し、この画面のために取り直さない。変える API がないので、文字で出すだけである
import type { ReactNode } from "react";
import { useSession } from "@/hooks/useSession";

export function AccountProfile(): ReactNode {
  const session = useSession();
  // 会員の画面の枠が、この 2 つの状態のときにだけ中身を描くので、ほかの状態ではここに来ない
  if (session.status !== "signedIn" && session.status !== "expired") return null;
  return (
    <dl className="flex flex-col gap-4">
      <div>
        <dt className="text-sm font-bold text-ink-soft">表示名</dt>
        {/* 利用者が付けた文字列なので、長いときは途中でも折り返す */}
        <dd className="wrap-anywhere">{session.user.displayName}</dd>
      </div>
      <div>
        <dt className="text-sm font-bold text-ink-soft">メールアドレス</dt>
        <dd className="wrap-anywhere">{session.user.email}</dd>
      </div>
    </dl>
  );
}
