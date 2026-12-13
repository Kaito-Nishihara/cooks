"use client";

// 「期限が切れた」の状態と、ログインし直すのを待つ操作(画面の共通仕様の 3.9、4.4、決定の記録 0069)。
// アプリ全体で 1 つだけ持つ。ダイアログ(ReLoginDialog)は app/providers.tsx が置く。hooks/ から部品を読み込まないためである。
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import type { CurrentUser } from "@/api/auth";
import { ApiError, CLIENT_ERROR_CODES } from "@/api/client";
import { SESSION_QUERY_KEY } from "@/hooks/sessionQueryKey";

type SessionExpiryContextValue = {
  /** 期限が切れる前の利用者。切れていないときは null。保存領域には書かない */
  expiredUser: CurrentUser | null;
  isDialogOpen: boolean;
  /**
   * 操作の要求を送る。401 と UNAUTHENTICATED が返ったら、ログインし直すのを待ち、同じ要求をもう一度送る。
   * ログインし直さずにダイアログを閉じたときは、返ってきた 401 をそのまま投げる
   */
  withReLogin: <T>(send: () => Promise<T>) => Promise<T>;
  /** ログインし直せたときに呼ぶ。状態を「ログインしている」に戻し、待っている操作を送り直す */
  resume: () => void;
  /** ログインし直さずにダイアログを閉じる。状態は「期限が切れた」のままにする */
  dismiss: () => void;
};

const SessionExpiryContext = createContext<SessionExpiryContextValue | null>(null);

/** ログインが切れたことを表す失敗か。LOGIN_FAILED も 401 なので、code まで見て分ける */
export function isSessionExpiredError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401 && error.code === CLIENT_ERROR_CODES.unauthenticated;
}

export function SessionExpiryProvider({ children }: Readonly<{ children: ReactNode }>): ReactNode {
  const queryClient = useQueryClient();
  const [expiredUser, setExpiredUser] = useState<CurrentUser | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  // 要求を送った後に状態が変わっても、最新の値を読めるように、状態と同じ値を持つ
  const expiredUserRef = useRef<CurrentUser | null>(null);
  // 2 つの操作が同時に 401 になっても、ダイアログは 1 つで済ませ、どちらも待たせる
  const waiting = useRef<((hasLoggedIn: boolean) => void)[]>([]);

  const waitForReLogin = useCallback((): Promise<boolean> => {
    // 期限が切れた間の取り直しで、置き場の値は null に変わっていることがある。先に、持っている利用者を見る
    const user = expiredUserRef.current ?? queryClient.getQueryData<CurrentUser | null>(SESSION_QUERY_KEY) ?? null;
    // 誰としてログインしていたかが分からなければ、ログインし直せない。枠がログインの画面へ移す
    if (!user) return Promise.resolve(false);
    expiredUserRef.current = user;
    setExpiredUser(user);
    setIsDialogOpen(true);
    return new Promise((resolve) => waiting.current.push(resolve));
  }, [queryClient]);

  const withReLogin = useCallback(
    async <T,>(send: () => Promise<T>): Promise<T> => {
      for (;;) {
        try {
          return await send();
        } catch (error) {
          if (!isSessionExpiredError(error) || !(await waitForReLogin())) throw error;
        }
      }
    },
    [waitForReLogin],
  );

  const settle = useCallback((hasLoggedIn: boolean): void => {
    setIsDialogOpen(false);
    const resolvers = waiting.current;
    waiting.current = [];
    for (const resolve of resolvers) resolve(hasLoggedIn);
  }, []);

  const resume = useCallback((): void => {
    expiredUserRef.current = null;
    setExpiredUser(null);
    settle(true);
  }, [settle]);
  const dismiss = useCallback((): void => settle(false), [settle]);

  const value = useMemo<SessionExpiryContextValue>(
    () => ({ expiredUser, isDialogOpen, withReLogin, resume, dismiss }),
    [expiredUser, isDialogOpen, withReLogin, resume, dismiss],
  );
  return <SessionExpiryContext.Provider value={value}>{children}</SessionExpiryContext.Provider>;
}

export function useSessionExpiry(): SessionExpiryContextValue {
  const value = useContext(SessionExpiryContext);
  if (!value) throw new Error("useSessionExpiry は SessionExpiryProvider の中で使う");
  return value;
}
