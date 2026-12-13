"use client";

// ログインの状態(画面の共通仕様の 3.9)。アプリ全体で 1 つだけ持ち、画面ごとに GET /api/me を呼ばない。
// 状態はブラウザの保存領域に書かない。古い値が残って、実際の状態と食い違うためである。
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { getCurrentUser, type CurrentUser } from "@/api/auth";
import { ApiError } from "@/api/client";
import { SESSION_QUERY_KEY } from "@/hooks/sessionQueryKey";
import { useSessionExpiry } from "@/hooks/useSessionExpiry";

export type SessionState =
  | { status: "checking" }
  | { status: "signedIn"; user: CurrentUser }
  | { status: "signedOut" }
  /** 操作の途中でログインが切れ、ログインし直すのを待っている。user は切れる前の利用者(決定の記録 0069) */
  | { status: "expired"; user: CurrentUser }
  /** auth-service が応答しないなどで、やり直しても確かめられない */
  | { status: "unknown" };

export type Session = SessionState & {
  /** 「もう一度」のボタンから呼ぶ */
  retry: () => void;
};

/** 401 はエラーにせず、ログインしていないことを表す null にする(4.4) */
export async function fetchSessionUser(signal?: AbortSignal): Promise<CurrentUser | null> {
  try {
    return await getCurrentUser(signal);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/** 取得の状態を、ログインの状態に直す */
export function toSessionState(
  query: Pick<UseQueryResult<CurrentUser | null>, "status" | "data">,
  expiredUser: CurrentUser | null = null,
): SessionState {
  // 期限が切れた間は、取り直しの結果によらず変えない。ログインの画面へ移って、入力中の内容が消えるためである
  if (expiredUser) return { status: "expired", user: expiredUser };
  if (query.status === "pending") return { status: "checking" };
  // 取り直しだけが失敗したときは、前に確かめた状態を使う。通信が一瞬切れただけで、画面を切り替えないためである
  if (query.data === undefined) return { status: "unknown" };
  return query.data ? { status: "signedIn", user: query.data } : { status: "signedOut" };
}

export function useSession(): Session {
  const { expiredUser } = useSessionExpiry();
  const query = useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: ({ signal }) => fetchSessionUser(signal),
    // タブに戻ってきたら、新しいとみなす時間の中でも取り直す。別のタブでログアウトしたことに気づくためである
    refetchOnWindowFocus: "always",
  });
  return {
    ...toSessionState(query, expiredUser),
    retry: () => {
      void query.refetch();
    },
  };
}
