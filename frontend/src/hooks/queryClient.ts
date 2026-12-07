// 取得した内容の置き場(TanStack Query)の設定(画面の共通仕様の 4.2、4.6、決定の記録 0021)。
import { QueryClient } from "@tanstack/react-query";
import { ApiError, CLIENT_ERROR_CODES } from "@/api/client";

/** 新しいとみなす時間。その間は、同じ内容を取り直さない */
export const STALE_TIME_MS = 30_000;

/** 読み取りのやり直しの回数。最初と合わせて 3 回送る。値は見込み(8 章) */
export const READ_RETRY_COUNT = 2;

// やり直しても結果が変わりうる失敗だけを、やり直す。400 番台と 500 は変わらないのでやり直さない
const RETRYABLE_CODES: ReadonlySet<string> = new Set([
  CLIENT_ERROR_CODES.network,
  CLIENT_ERROR_CODES.timeout,
  CLIENT_ERROR_CODES.unavailable,
]);

/** 読み取りをやり直すか。failureCount は、それまでに失敗した回数から 1 を引いた数(0 から数える) */
export function shouldRetryRead(failureCount: number, error: unknown): boolean {
  return failureCount < READ_RETRY_COUNT && error instanceof ApiError && RETRYABLE_CODES.has(error.code);
}

/** やり直すまでの間。1 回目は 1 秒、2 回目は 2 秒 */
export function readRetryDelay(failureCount: number): number {
  return 1_000 * 2 ** failureCount;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        retry: shouldRetryRead,
        retryDelay: readRetryDelay,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
      },
      // 操作は自動でやり直さない。応答だけが届かなかったときに、同じ操作が 2 回走るためである
      mutations: { retry: false },
    },
  });
}
