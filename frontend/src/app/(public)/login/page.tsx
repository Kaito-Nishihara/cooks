import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

// ログインが要らない画面なので、ログインの状態を待たずにフォームを出す(「機能設計: 登録とログイン」の 3.4)
export const metadata: Metadata = { title: "ログイン" };

export default function LoginPage(): ReactNode {
  return <LoginForm />;
}
