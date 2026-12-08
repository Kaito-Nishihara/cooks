import type { ReactNode } from "react";
import { MemberGate } from "@/components/layout/MemberGate";

// ログインが要る画面は、すべてここに置く。枠の付け忘れを起こさないためである(画面の共通仕様の 3.13)
export default function MemberLayout({ children }: Readonly<{ children: ReactNode }>): ReactNode {
  return <MemberGate>{children}</MemberGate>;
}
