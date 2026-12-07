// 読み取りのやり直しの決まり(画面の共通仕様の 4.6)
import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/client";
import { readRetryDelay, shouldRetryRead } from "@/hooks/queryClient";

const errorOf = (status: number, code: string): ApiError => new ApiError({ status, code, message: "x" });

describe("shouldRetryRead", () => {
  it.each(["NETWORK_ERROR", "TIMEOUT", "DEPENDENCY_UNAVAILABLE"])("%s は 2 回までやり直す(合わせて 3 回送る)", (code) => {
    const error = errorOf(503, code);
    expect([0, 1, 2].map((count) => shouldRetryRead(count, error))).toEqual([true, true, false]);
  });

  it.each([
    [400, "VALIDATION_FAILED"],
    [401, "UNAUTHENTICATED"],
    [404, "NOT_FOUND"],
    [500, "INTERNAL_ERROR"],
    [500, "UNEXPECTED_RESPONSE"],
  ])("%i の %s は、やり直しても変わらないので、やり直さない", (status, code) => {
    expect(shouldRetryRead(0, errorOf(status, code))).toBe(false);
  });

  it("ApiError でない失敗は、やり直さない", () => {
    expect(shouldRetryRead(0, new Error("x"))).toBe(false);
  });
});

describe("readRetryDelay", () => {
  it("1 回目は 1 秒後、2 回目はさらに 2 秒後にやり直す", () => {
    expect([readRetryDelay(0), readRetryDelay(1)]).toEqual([1_000, 2_000]);
  });
});
