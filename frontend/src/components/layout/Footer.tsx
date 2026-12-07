import type { ReactNode } from "react";

/** どの画面にも、成分表の出典を出す(画面の共通仕様の 3.5、要件定義の 7.2) */
export function Footer(): ReactNode {
  return (
    <footer className="border-t border-line">
      <p className="mx-auto w-full max-w-content px-4 py-6 text-xs text-ink-soft">日本食品標準成分表(八訂)増補2023年から引用</p>
    </footer>
  );
}
