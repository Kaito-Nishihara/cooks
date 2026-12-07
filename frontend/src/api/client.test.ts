// API のクライアントの単体テスト(画面の共通仕様の 4.1、4.7、4.8)。
// fetch を差し替えて、応答ごとに ApiError の中身を確かめる。
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { ApiError, LIST_MAX_PAGES, listAll, request, type Page } from "@/api/client";

const fetchMock = vi.fn<typeof fetch>();
// 各テストの後で元に戻すため、テストごとに作り直す
let consoleError: MockInstance<typeof console.error>;

beforeEach(() => {
  fetchMock.mockReset();
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
}

async function failure(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => null,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

describe("listAll", () => {
  it("AC-UI-44 nextCursor が 2 回続き、3 回目に null になると、3 回呼んで全件を返す", async () => {
    const pages: Page<number>[] = [
      { items: [1, 2], nextCursor: "c1" },
      { items: [3, 4], nextCursor: "c2" },
      { items: [5], nextCursor: null },
    ];
    const fetchPage = vi.fn<(cursor: string | undefined, limit: number) => Promise<Page<number>>>();
    for (const page of pages) fetchPage.mockResolvedValueOnce(page);

    await expect(listAll(fetchPage)).resolves.toEqual([1, 2, 3, 4, 5]);
    expect(fetchPage).toHaveBeenCalledTimes(3);
    // カーソルは受け取った文字列をそのまま渡し、1 回あたり 100 件を頼む
    expect(fetchPage.mock.calls).toEqual([
      [undefined, 100],
      ["c1", 100],
      ["c2", 100],
    ]);
  });

  it("20 回呼んでも終わらないと、UNEXPECTED_RESPONSE で失敗する", async () => {
    const fetchPage = vi.fn(() => Promise.resolve({ items: [1], nextCursor: "next" }));

    const error = await failure(listAll(fetchPage));
    expect(error.code).toBe("UNEXPECTED_RESPONSE");
    expect(fetchPage).toHaveBeenCalledTimes(LIST_MAX_PAGES);
  });

  it("途中の 1 回が失敗すると、途中までの結果を返さずに失敗する", async () => {
    const broken = new ApiError({ status: 503, code: "DEPENDENCY_UNAVAILABLE", message: "x" });
    const fetchPage = vi
      .fn<(cursor: string | undefined) => Promise<Page<number>>>()
      .mockResolvedValueOnce({ items: [1], nextCursor: "c1" })
      .mockRejectedValueOnce(broken);

    await expect(listAll(fetchPage)).rejects.toBe(broken);
  });
});

describe("request の成功", () => {
  it("200 の本文を返し、同じオリジンのクッキーだけを付け、Authorization を付けない", async () => {
    fetchMock.mockResolvedValue(json(200, { id: "u1" }));

    await expect(request("GET", "/api/me")).resolves.toEqual({ id: "u1" });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/me");
    expect(init?.credentials).toBe("same-origin");
    expect(new Headers(init?.headers).has("Authorization")).toBe(false);
  });

  it("本文を JSON で送り、パスの値とクエリを URL の形に直して入れる", async () => {
    fetchMock.mockResolvedValue(json(201, {}));

    await request("PUT", "/api/books/{bookId}/recipe-edits/{slug}", {
      params: { bookId: "b 1", slug: "親子丼" },
      query: { limit: 100, cursor: undefined },
      body: { servings: 2 },
    });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/books/b%201/recipe-edits/%E8%A6%AA%E5%AD%90%E4%B8%BC?limit=100");
    expect(init?.body).toBe('{"servings":2}');
    expect(new Headers(init?.headers).get("Content-Type")).toBe("application/json");
  });

  it("204 は値なしで返す", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(request("POST", "/api/auth/logout")).resolves.toBeUndefined();
  });

  it("成功の状態なのに JSON として読めないと、UNEXPECTED_RESPONSE で失敗する", async () => {
    fetchMock.mockResolvedValue(new Response("<html>", { status: 200 }));

    expect((await failure(request("GET", "/api/me"))).code).toBe("UNEXPECTED_RESPONSE");
  });
});

describe("request の失敗", () => {
  it("エラーの形の本文から、状態、code、message、details、問い合わせ番号を取る", async () => {
    fetchMock.mockResolvedValue(
      json(409, { code: "LIMIT_EXCEEDED", message: "上限です。", details: { limit: 20 } }, { "X-Request-Id": "abc-123" }),
    );

    const error = await failure(request("POST", "/api/books"));
    expect(error).toMatchObject({
      status: 409,
      code: "LIMIT_EXCEEDED",
      message: "上限です。",
      details: { limit: 20 },
      requestId: "abc-123",
    });
  });

  it("英数字とハイフンの 64 文字以内でない問い合わせ番号は、捨てる", async () => {
    fetchMock.mockResolvedValue(json(500, { code: "INTERNAL_ERROR", message: "x" }, { "X-Request-Id": "<script>" }));

    expect((await failure(request("GET", "/api/me"))).requestId).toBeNull();
  });

  it.each([
    [401, "UNAUTHENTICATED"],
    [502, "DEPENDENCY_UNAVAILABLE"],
    [503, "DEPENDENCY_UNAVAILABLE"],
    [504, "DEPENDENCY_UNAVAILABLE"],
    [500, "UNEXPECTED_RESPONSE"],
  ])("エラーの形でない %i は、%s にする", async (status, code) => {
    fetchMock.mockResolvedValue(new Response("<html>Bad Gateway</html>", { status }));

    const error = await failure(request("GET", "/api/me"));
    expect(error).toMatchObject({ status, code });
  });

  it("つながらないと、状態 0 の NETWORK_ERROR にする", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await failure(request("GET", "/api/me"))).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
  });

  it("期限を過ぎると、TIMEOUT にする", async () => {
    const timeout = new AbortController();
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(timeout.signal);
    fetchMock.mockImplementation(() => {
      timeout.abort(new DOMException("timeout", "TimeoutError"));
      return Promise.reject(timeout.signal.reason);
    });

    expect((await failure(request("GET", "/api/me"))).code).toBe("TIMEOUT");
  });

  it("呼ぶ側が取りやめたときは、ApiError にせず、記録もしない", async () => {
    const caller = new AbortController();
    const reason = new DOMException("aborted", "AbortError");
    fetchMock.mockImplementation(() => {
      caller.abort(reason);
      return Promise.reject(reason);
    });

    await expect(request("GET", "/api/me", { signal: caller.signal })).rejects.toBe(reason);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("失敗の記録に、パスの形と問い合わせ番号を出し、値を入れたパスと本文を出さない", async () => {
    fetchMock.mockResolvedValue(json(500, { code: "INTERNAL_ERROR", message: "秘密の文" }, { "X-Request-Id": "r-1" }));

    await failure(request("PUT", "/api/books/{bookId}", { params: { bookId: "b-secret" }, body: { email: "a@example.com" } }));
    const logged = consoleError.mock.calls.flat().join(" ");
    expect(logged).toContain("PUT /api/books/{bookId} status=500 code=INTERNAL_ERROR requestId=r-1");
    expect(logged).not.toMatch(/b-secret|a@example\.com|秘密の文/);
  });

  it("expectedStatuses に入れた状態は、記録しない", async () => {
    fetchMock.mockResolvedValue(json(401, { code: "UNAUTHENTICATED", message: "x" }));

    await failure(request("GET", "/api/me", { expectedStatuses: [401] }));
    expect(consoleError).not.toHaveBeenCalled();
  });
});

describe("送り先", () => {
  it.each(["https://example.com/api/me", "//example.com/api/me", "/api//example.com", "/other", "/api"])(
    "%s は、送らずに失敗する",
    async (route) => {
      await expect(request("GET", route)).rejects.toThrow("API のパスは /api で始める");
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );
});
