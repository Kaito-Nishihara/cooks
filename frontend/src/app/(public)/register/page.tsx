import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RegisterForm } from "@/components/auth/RegisterForm";

// ログインが要らない画面なので、ログインの状態を待たずにフォームを出す(「機能設計: 登録とログイン」の 3.4)
export const metadata: Metadata = { title: "登録" };

export default function RegisterPage(): ReactNode {
  return <RegisterForm />;
}
