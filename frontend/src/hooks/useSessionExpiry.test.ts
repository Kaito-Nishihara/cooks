// ログインが切れたことを表す失敗の見分け方(画面の共通仕様の 4.4)
import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/client";
import { isSessionExpiredError } from "@/hooks/useSessionExpiry";

describe("isSessionExpiredError", () => {
  it("401 と UNAUTHENTICATED のときだけ true", () => {
    expect(isSessionExpiredError(new ApiError({ status: 401, code: "UNAUTHENTICATED", message: "x" }))).toBe(true);
  });

  it.each([
    ["401 と LOGIN_FAILED(今のパスワードの誤り)", new ApiError({ status: 401, code: "LOGIN_FAILED", message: "x" })],
    ["403 と FORBIDDEN", new ApiError({ status: 403, code: "FORBIDDEN", message: "x" })],
    ["ApiError でない例外", new Error("UNAUTHENTICATED")],
  ])("%s では false", (_, error) => {
    expect(isSessionExpiredError(error)).toBe(false);
  });
});
