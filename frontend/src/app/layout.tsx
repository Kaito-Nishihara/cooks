import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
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

// ヘッダー、フッター、本文へ移動のリンクは、画面の骨組みの 3 つ目の PR で足す
export default function RootLayout({ children }: Readonly<{ children: ReactNode }>): ReactNode {
  return (
    <html lang="ja">
      <body>
        <Providers>
          <main id="main" className="mx-auto max-w-content px-4 py-16">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}
