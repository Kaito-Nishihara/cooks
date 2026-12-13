"use client";

// 取得した内容の置き場と、通知の並びを、アプリ全体に配る(画面の共通仕様の 3.13)。
// ログインの状態も、取得した内容の置き場の ["me"] に持つ(useSession)。
import { QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ReLoginDialog } from "@/components/layout/ReLoginDialog";
import { ToastStack } from "@/components/ui/ToastStack";
import { createQueryClient } from "@/hooks/queryClient";
import { SessionExpiryProvider } from "@/hooks/useSessionExpiry";
import { ToastProvider, useToast } from "@/hooks/useToast";

export function Providers({ children }: Readonly<{ children: ReactNode }>): ReactNode {
  // 描き直しのたびに作り直すと、取得した内容が消えるため、最初の 1 回だけ作る
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <SessionExpiryProvider>
        <ToastProvider>
          {children}
          <Toasts />
          <ReLoginDialog />
        </ToastProvider>
      </SessionExpiryProvider>
    </QueryClientProvider>
  );
}

function Toasts(): ReactNode {
  const { items, close } = useToast();
  return <ToastStack items={items} onClose={close} />;
}
