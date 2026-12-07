"use client";

// 取得した内容の置き場を、アプリ全体に配る(画面の共通仕様の 3.13)。
// ログインの状態も、この置き場の ["me"] に持つ(useSession)。
import { QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { createQueryClient } from "@/hooks/queryClient";

export function Providers({ children }: Readonly<{ children: ReactNode }>): ReactNode {
  // 描き直しのたびに作り直すと、取得した内容が消えるため、最初の 1 回だけ作る
  const [queryClient] = useState(createQueryClient);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
