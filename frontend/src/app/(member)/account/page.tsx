import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountProfile } from "@/components/account/AccountProfile";
import { ChangePasswordForm } from "@/components/account/ChangePasswordForm";

export const metadata: Metadata = { title: "アカウント" };

// アカウントの画面(「機能設計: 登録とログイン」の 3.5)。ログインの状態は、会員の画面の枠が見る
export default function AccountPage(): ReactNode {
  return (
    <div className="mx-auto flex w-full max-w-narrow flex-col gap-8">
      <h1 className="font-serif text-3xl font-bold">アカウント</h1>
      <AccountProfile />
      <ChangePasswordForm />
    </div>
  );
}
