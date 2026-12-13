// ログインの状態の決め方(画面の共通仕様の 3.9、4.4)
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchSessionUser, toSessionState } from "@/hooks/useSession";

const user = { id: "u1", email: "misaki@example.com", displayName: "みさき" };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("fetchSessionUser", () => {
  it("GET /api/me が 401 を返すと、エラーにせず null を返し、失敗として記録しない", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json({ code: "UNAUTHENTICATED", message: "x" }, { status: 401 }))),
    );

    await expect(fetchSessionUser()).resolves.toBeNull();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("GET /api/me が 503 を返すと、失敗にする", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response("down", { status: 503 }))));

    await expect(fetchSessionUser()).rejects.toMatchObject({ code: "DEPENDENCY_UNAVAILABLE" });
  });
});

describe("toSessionState", () => {
  it.each([
    ["取得中", { status: "pending", data: undefined }, { status: "checking" }],
    ["200", { status: "success", data: user }, { status: "signedIn", user }],
    ["401", { status: "success", data: null }, { status: "signedOut" }],
    ["やり直しても失敗", { status: "error", data: undefined }, { status: "unknown" }],
    ["取り直しだけが失敗", { status: "error", data: user }, { status: "signedIn", user }],
  ] as const)("%s のとき", (_, query, expected) => {
    expect(toSessionState(query)).toEqual(expected);
  });

  // 期限が切れた間は、どの取り直しの結果でも変えない(決定の記録 0069)
  it.each([
    ["200", { status: "success", data: user }],
    ["401", { status: "success", data: null }],
    ["失敗", { status: "error", data: undefined }],
    ["取得中", { status: "pending", data: undefined }],
  ] as const)("期限が切れた間は、取り直しが %s でも、切れる前の利用者を持ったままにする", (_, query) => {
    const before = { ...user, displayName: "切れる前" };
    expect(toSessionState(query, before)).toEqual({ status: "expired", user: before });
  });
});
