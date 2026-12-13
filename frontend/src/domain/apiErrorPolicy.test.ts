import { describe, expect, it } from "vitest";
import { lockedMinutes, loginRejectionMessage, showsRequestId } from "@/domain/apiErrorPolicy";

describe("showsRequestId", () => {
  it.each(["INTERNAL_ERROR", "DEPENDENCY_UNAVAILABLE", "UNEXPECTED_RESPONSE", "CROSS_SITE_REQUEST", "NEW_CODE"])("%s では出す", (code) => {
    expect(showsRequestId(code)).toBe(true);
  });

  it.each(["VALIDATION_FAILED", "LOGIN_FAILED", "LOGIN_LOCKED", "NETWORK_ERROR", "TIMEOUT"])("%s では出さない", (code) => {
    expect(showsRequestId(code)).toBe(false);
  });
});

describe("lockedMinutes", () => {
  it.each([
    [841, 15],
    [60, 1],
    [61, 2],
    [1, 1],
  ])("%i 秒は %i 分", (seconds, minutes) => {
    expect(lockedMinutes(seconds)).toBe(minutes);
  });

  it.each([undefined, null, "841", 0, -5, Number.NaN])("%s のときは 1 分", (value) => {
    expect(lockedMinutes(value)).toBe(1);
  });
});

describe("loginRejectionMessage", () => {
  it("LOGIN_FAILED では、どちらの欄が違うかを示さない文を返す", () => {
    expect(loginRejectionMessage("LOGIN_FAILED", null)).toBe("メールアドレスかパスワードが違います。");
  });

  it("LOGIN_LOCKED では、残りの分を入れた文を返す", () => {
    expect(loginRejectionMessage("LOGIN_LOCKED", { retryAfterSeconds: 841 })).toBe(
      "ログインの失敗が続いたため、あと 15 分は受け付けません",
    );
  });

  it.each(["UNAUTHENTICATED", "VALIDATION_FAILED", "DEPENDENCY_UNAVAILABLE", "NETWORK_ERROR"])("%s では null を返す", (code) => {
    expect(loginRejectionMessage(code, null)).toBeNull();
  });
});
