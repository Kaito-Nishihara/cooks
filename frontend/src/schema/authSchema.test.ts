// 入力欄のスキーマ(「機能設計: 登録とログイン」の 4.1)。期待する文は仕様の表から書き写した
import { describe, expect, it } from "vitest";
import { emailSchema, currentPasswordSchema, newPasswordSchema } from "@/schema/authSchema";

function firstError(result: { success: boolean; error?: { issues: { message: string }[] } }): string | undefined {
  return result.success ? undefined : result.error?.issues[0]?.message;
}

describe("emailSchema", () => {
  it.each(["misaki@example.com", "  Misaki@Example.COM ", "misaki+recipe@example.co.jp"])("%s は通る", (value) => {
    expect(emailSchema.safeParse(value).success).toBe(true);
  });

  it("前後の空白を取った値を返す", () => {
    expect(emailSchema.parse("  misaki@example.com ")).toBe("misaki@example.com");
  });

  it.each(["misaki@localhost", "misaki@example..com", "ｍｉｓａｋｉ＠ｅｘａｍｐｌｅ．ｃｏｍ", "みさき@example.com", "misaki example@example.com"])(
    "AC-AUTH-55 %s は形の誤りになる",
    (value) => {
      expect(firstError(emailSchema.safeParse(value))).toBe("メールアドレスの形が正しくありません。半角の英数字と記号で入れてください。");
    },
  );

  it("空白だけは、ないとみなす", () => {
    expect(firstError(emailSchema.safeParse("   "))).toBe("メールアドレスを入れてください。");
  });
});

describe("パスワード", () => {
  it("ログインでは、11 文字でも通る", () => {
    expect(currentPasswordSchema.safeParse("abcdefghijk").success).toBe(true);
  });

  it("AC-AUTH-53 登録では、11 文字は短すぎる", () => {
    expect(firstError(newPasswordSchema.safeParse("abcdefghijk"))).toBe("12 文字以上で入れてください。");
  });

  it("ひらがな 12 文字(36 バイト)は通り、25 文字(75 バイト)は長すぎる", () => {
    expect(newPasswordSchema.safeParse("あ".repeat(12)).success).toBe(true);
    expect(firstError(newPasswordSchema.safeParse("あ".repeat(25)))).toBe(
      "パスワードが長すぎます。半角なら 72 文字、全角なら 24 文字までを目安に短くしてください。",
    );
  });

  it("前後の空白を取らない", () => {
    expect(currentPasswordSchema.parse(" secret ")).toBe(" secret ");
  });

  it("空は、ないとみなし、ほかの誤りを出さない", () => {
    const result = newPasswordSchema.safeParse("");
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.message)).toEqual(["パスワードを入れてください。"]);
  });

  it("制御文字は使えない", () => {
    expect(firstError(currentPasswordSchema.safeParse("pass\u0000word"))).toBe("使えない文字が入っています。");
  });
});
