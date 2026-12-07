import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import "./globals.css";
import { Providers } from "./providers";

// タブの題は「<画面の名前> | おうちレシピ帖」。レシピ一覧だけは名前だけにする(画面の共通仕様の 3.5)
export const metadata: Metadata = {
  title: { default: "おうちレシピ帖", template: "%s | おうちレシピ帖" },
};

// 拡大を禁じる設定(maximum-scale、user-scalable)は書かない(3.4)
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

// 上からヘッダー、本文、フッターの順に置く(3.5)
export default function RootLayout({ children }: Readonly<{ children: ReactNode }>): ReactNode {
  return (
    <html lang="ja">
      <body className="flex min-h-screen flex-col">
        <Providers>
          <Header />
          {/* 本文へ移動のリンクがフォーカスを移せるよう、tabIndex を -1 にする。Tab キーでは止まらない */}
          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-content flex-1 px-4 py-16">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
