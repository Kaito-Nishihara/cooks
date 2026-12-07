// API の失敗を、部品が読める形にする。部品は src/api/ を読み込めない(画面の共通仕様の 3.13)ため、
// ApiError の中身を写した値を hooks から渡す。
import { ApiError } from "@/api/client";

export type ApiFailure = {
  status: number;
  code: string;
  message: string;
  details: Readonly<Record<string, unknown>> | null;
  requestId: string | null;
};

/** ApiError を写す。ApiError でない例外は、画面の不具合なので、そのまま投げ直す */
export function toApiFailure(error: unknown): ApiFailure {
  if (!(error instanceof ApiError)) throw error;
  return { status: error.status, code: error.code, message: error.message, details: error.details, requestId: error.requestId };
}

/** 要求を送り、成功なら null、失敗なら ApiFailure を返す */
export async function attempt(run: () => Promise<unknown>): Promise<ApiFailure | null> {
  try {
    await run();
    return null;
  } catch (error) {
    return toApiFailure(error);
  }
}
