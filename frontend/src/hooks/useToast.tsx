"use client";

// 通知の並び(画面の共通仕様の 3.6)。アプリ全体で 1 つだけ持ち、画面のどこからでも出せるようにする。
// 並べて見せる部品(ToastStack)は app/providers.tsx が置く。hooks/ から部品を読み込まないためである。
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export type ToastTone = "success" | "error";

export type ToastItem = {
  id: string;
  tone: ToastTone;
  message: string;
  requestId?: string | null;
};

/** 同時に出す通知の数 */
export const MAX_TOASTS = 3;

/**
 * 通知を 1 つ足す。数を超えたら、一番古い成功の通知を消す。
 * 成功の通知がないとき(すべてエラー)は、一番古いものを消す。仕様に書いていないので、ここで決めた
 */
export function addToast(items: readonly ToastItem[], item: ToastItem): ToastItem[] {
  const next = [...items, item];
  if (next.length <= MAX_TOASTS) return next;
  const oldestSuccess = next.findIndex((candidate) => candidate.tone === "success");
  const removeAt = oldestSuccess === -1 ? 0 : oldestSuccess;
  return next.filter((_, index) => index !== removeAt);
}

type ToastContextValue = {
  items: readonly ToastItem[];
  showSuccess: (message: string) => void;
  showError: (message: string, requestId?: string | null) => void;
  close: (id: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: Readonly<{ children: ReactNode }>): ReactNode {
  const [items, setItems] = useState<ToastItem[]>([]);

  const show = useCallback((tone: ToastTone, message: string, requestId?: string | null): void => {
    setItems((current) => addToast(current, { id: crypto.randomUUID(), tone, message, requestId }));
  }, []);
  const close = useCallback((id: string): void => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      items,
      showSuccess: (message) => show("success", message),
      showError: (message, requestId) => show("error", message, requestId),
      close,
    }),
    [items, show, close],
  );
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToast は ToastProvider の中で使う");
  return value;
}
