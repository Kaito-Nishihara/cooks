// API を呼ぶ 1 つの関数と、ApiError(画面の共通仕様の 4.1、4.7、4.8)。
// エラーの形の読み取り、期限、問い合わせ番号の取り出しを、ここ 1 か所で行う。
// fetch を呼んでよいのは、このファイルだけである(lint で確かめる)。

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** 画面の中だけで使う code。サービスは返さない */
export const CLIENT_ERROR_CODES = {
  network: "NETWORK_ERROR",
  timeout: "TIMEOUT",
  unauthenticated: "UNAUTHENTICATED",
  unavailable: "DEPENDENCY_UNAVAILABLE",
  unexpected: "UNEXPECTED_RESPONSE",
} as const;

const MESSAGES = {
  network: "通信できませんでした。接続を確かめて、もう一度お試しください。",
  unauthenticated: "ログインが必要です。",
  unavailable: "今、この機能を使えません。しばらくしてから、もう一度お試しください。",
  unexpected: "うまく処理できませんでした。",
} as const;

/** 要求の期限。サービスの間の期限(やり直しを含めて 6 秒ほど)より長くする。値は見込み(8 章) */
export const REQUEST_TIMEOUT_MS = 15_000;

/** 全件を取るときの、1 回あたりの件数と、繰り返しの上限(4.8) */
export const LIST_PAGE_LIMIT = 100;
export const LIST_MAX_PAGES = 20;

// サービスが受け付ける要求の識別子の形と同じ条件(4.7)。外れた値は画面に出さない
const REQUEST_ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;

/** API の失敗はすべてこの形にする。画面が、どの失敗も同じに扱えるようにするためである */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Readonly<Record<string, unknown>> | null;
  readonly requestId: string | null;

  constructor(init: {
    status: number;
    code: string;
    message: string;
    details?: Readonly<Record<string, unknown>> | null;
    requestId?: string | null;
  }) {
    super(init.message);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.details = init.details ?? null;
    this.requestId = init.requestId ?? null;
  }
}

export type PathParams = Readonly<Record<string, string>>;
export type QueryParams = Readonly<Record<string, string | number | undefined>>;

export interface RequestOptions {
  /** パスの {名前} に入れる値。値は URL の形に直して入れる */
  params?: PathParams;
  query?: QueryParams;
  body?: unknown;
  /** 呼ぶ側の取りやめ(TanStack Query が渡す) */
  signal?: AbortSignal;
  /** 失敗として記録しない状態。例: GET /api/me の 401 は、ログインしていないだけである(4.4) */
  expectedStatuses?: readonly number[];
}

/**
 * API に要求を送る。
 * route は仕様のパスの形(例: "/api/books/{bookId}/members")で渡す。
 * 失敗の記録に、値を入れたパスではなく、この形を出すためである(4.7)。
 */
export async function request<T>(method: HttpMethod, route: string, options: RequestOptions = {}): Promise<T> {
  const url = buildUrl(route, options.params, options.query);
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const signal = options.signal ? AbortSignal.any([timeout, options.signal]) : timeout;
  const hasBody = options.body !== undefined;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      // クッキーは同じオリジンにだけ付ける。Authorization は入口が付けるので、ここでは付けない
      credentials: "same-origin",
      headers: hasBody ? { "Content-Type": "application/json", Accept: "application/json" } : { Accept: "application/json" },
      body: hasBody ? JSON.stringify(options.body) : undefined,
      signal,
    });
  } catch (cause) {
    // 呼ぶ側が取りやめたときは、失敗ではないので、そのまま返す
    if (options.signal?.aborted) throw cause;
    const error = new ApiError({
      status: 0,
      code: timeout.aborted ? CLIENT_ERROR_CODES.timeout : CLIENT_ERROR_CODES.network,
      message: MESSAGES.network,
    });
    logFailure(method, route, error);
    throw error;
  }

  const requestId = readRequestId(response);
  if (response.ok) {
    if (response.status === 204) return undefined as T;
    try {
      return (await response.json()) as T;
    } catch {
      const error = new ApiError({
        status: response.status,
        code: CLIENT_ERROR_CODES.unexpected,
        message: MESSAGES.unexpected,
        requestId,
      });
      logFailure(method, route, error);
      throw error;
    }
  }

  const error = await toApiError(response, requestId);
  if (!options.expectedStatuses?.includes(error.status)) logFailure(method, route, error);
  throw error;
}

/** 1 回分の一覧の形(API の共通仕様の 4.6) */
export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

/**
 * nextCursor が null になるまで繰り返し呼び、全件を返す(4.8)。
 * 途中の 1 回が失敗したら全体を失敗にする。途中までの結果を、全件として見せないためである。
 */
export async function listAll<T>(fetchPage: (cursor: string | undefined, limit: number) => Promise<Page<T>>): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | undefined;
  for (let count = 0; count < LIST_MAX_PAGES; count += 1) {
    const page = await fetchPage(cursor, LIST_PAGE_LIMIT);
    items.push(...page.items);
    if (page.nextCursor === null) return items;
    // カーソルは中身を読まず、受け取った文字列をそのまま渡す
    cursor = page.nextCursor;
  }
  // 終わらない繰り返しを防ぐ。件数の上限が最も大きい一覧でも 10 回で終わる
  throw new ApiError({ status: 200, code: CLIENT_ERROR_CODES.unexpected, message: MESSAGES.unexpected });
}

function buildUrl(route: string, params: PathParams = {}, query: QueryParams = {}): string {
  // ほかのサイトの住所を渡せないように、/api で始まる同じオリジンのパスだけを受け付ける
  if (!/^\/api\/[^/]/.test(route) || route.includes("//")) {
    throw new Error(`API のパスは /api で始める: ${route}`);
  }
  const path = route.replace(/\{([^}]+)\}/g, (_, name: string) => {
    const value = params[name];
    if (value === undefined) throw new Error(`パスの値がない: ${name}`);
    return encodeURIComponent(value);
  });
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) search.set(key, String(value));
  }
  const queryString = search.toString();
  return queryString ? `${path}?${queryString}` : path;
}

function readRequestId(response: Response): string | null {
  const value = response.headers.get("X-Request-Id");
  return value !== null && REQUEST_ID_PATTERN.test(value) ? value : null;
}

async function toApiError(response: Response, requestId: string | null): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  if (isErrorBody(body)) {
    return new ApiError({ status: response.status, code: body.code, message: body.message, details: body.details, requestId });
  }
  // 入口が自分で返す応答は、エラーの形でないことがある。そのときは状態から code を決める
  const status = response.status;
  if (status === 401) {
    return new ApiError({ status, code: CLIENT_ERROR_CODES.unauthenticated, message: MESSAGES.unauthenticated, requestId });
  }
  if (status === 502 || status === 503 || status === 504) {
    return new ApiError({ status, code: CLIENT_ERROR_CODES.unavailable, message: MESSAGES.unavailable, requestId });
  }
  return new ApiError({ status, code: CLIENT_ERROR_CODES.unexpected, message: MESSAGES.unexpected, requestId });
}

function isErrorBody(
  body: unknown,
): body is { code: string; message: string; details?: Readonly<Record<string, unknown>> | null } {
  if (typeof body !== "object" || body === null) return false;
  const candidate = body as Record<string, unknown>;
  const details = candidate.details;
  return (
    typeof candidate.code === "string" &&
    typeof candidate.message === "string" &&
    (details === undefined || details === null || (typeof details === "object" && !Array.isArray(details)))
  );
}

// 本文、メールアドレス、招待の文字列は出さない。メソッド、パスの形、状態、code、問い合わせ番号だけを出す(4.7)
function logFailure(method: HttpMethod, route: string, error: ApiError): void {
  console.error(
    `API の失敗: ${method} ${route} status=${error.status} code=${error.code} requestId=${error.requestId ?? "-"}`,
  );
}
