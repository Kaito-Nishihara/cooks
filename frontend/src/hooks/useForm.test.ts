import { describe, expect, it } from "vitest";
import { firstErrorsByField, readServerFieldErrors } from "@/hooks/useForm";

describe("firstErrorsByField", () => {
  it("1 つの欄には、最初の誤りだけを残す", () => {
    expect(
      firstErrorsByField([
        { path: ["email"], message: "1 つ目" },
        { path: ["email"], message: "2 つ目" },
        { path: ["password"], message: "パスワード" },
      ]),
    ).toEqual({ email: "1 つ目", password: "パスワード" });
  });
});

describe("readServerFieldErrors", () => {
  it("path と message が文字列のものだけを読む", () => {
    expect(
      readServerFieldErrors({
        fields: [
          { path: "email", code: "INVALID_FORMAT", message: "形が正しくありません。" },
          { path: 3, message: "x" },
          "x",
        ],
      }),
    ).toEqual([{ path: "email", message: "形が正しくありません。" }]);
  });

  it("fields がないときは空にする", () => {
    expect(readServerFieldErrors(null)).toEqual([]);
    expect(readServerFieldErrors({ fields: "x" })).toEqual([]);
  });
});
