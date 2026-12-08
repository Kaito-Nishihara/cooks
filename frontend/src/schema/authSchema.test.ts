// 入力欄のスキーマ(「機能設計: 登録とログイン」の 4.1)。期待する文は仕様の表から書き写した
import { describe, expect, it } from "vitest";
import { currentPasswordSchema, displayNameSchema, emailSchema, newPasswordSchema } from "@/schema/authSchema";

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

// 境界の値は、両側を並べて書く。比べる向きや数を 1 つずらした実装を、どちらかの例で落とすためである
describe("パスワードの長さの境界", () => {
  it("登録では、半角 12 文字は通る", () => {
    expect(newPasswordSchema.safeParse("abcdefghijkl").success).toBe(true);
  });

  it("全角の英字は、NFKC で半角にしてから数える", () => {
    expect(firstError(newPasswordSchema.safeParse("ａｂｃｄｅｆｇｈｉｊｋ"))).toBe("12 文字以上で入れてください。");
  });

  it("半角 72 バイトは通り、73 バイトは長すぎる", () => {
    expect(currentPasswordSchema.safeParse("a".repeat(72)).success).toBe(true);
    expect(currentPasswordSchema.safeParse("a".repeat(73)).success).toBe(false);
  });

  it("ひらがな 24 文字(72 バイト)は通る", () => {
    expect(newPasswordSchema.safeParse("あ".repeat(24)).success).toBe(true);
  });
});

describe("displayNameSchema", () => {
  const tooLong = "50 文字までで入れてください。";
  const forbidden = "使えない文字が入っています。改行などを取り除いてください。";

  it("AC-AUTH-15 前後の全角の空白を取った値を返す", () => {
    expect(displayNameSchema.parse("\u3000みさき\u3000")).toBe("みさき");
  });

  it("途中の空白は残す", () => {
    expect(displayNameSchema.parse("山田 太郎")).toBe("山田 太郎");
  });

  it("NFC で正規化した値を返す。「か」と濁点は「が」1 文字になる", () => {
    expect(displayNameSchema.parse("か\u3099")).toBe("が");
  });

  it("NFKC にはしない。全角の英字はそのまま残す", () => {
    expect(displayNameSchema.parse("ＭＩＳＡＫＩ")).toBe("ＭＩＳＡＫＩ");
  });

  it.each([
    ["空", ""],
    ["AC-AUTH-19 全角の空白 3 つ", "\u3000\u3000\u3000"],
  ])("%s は、ないとみなす", (_label, value) => {
    expect(firstError(displayNameSchema.safeParse(value))).toBe("表示名を入れてください。");
  });

  it("1 文字は通る", () => {
    expect(displayNameSchema.safeParse("み").success).toBe(true);
  });

  it("AC-AUTH-16 50 文字は通り、51 文字は長すぎる", () => {
    expect(displayNameSchema.safeParse("あ".repeat(50)).success).toBe(true);
    expect(firstError(displayNameSchema.safeParse("あ".repeat(51)))).toBe(tooLong);
  });

  it("AC-AUTH-18 「𠮷」は 1 文字と数える。50 個は通り、51 個は長すぎる", () => {
    expect(displayNameSchema.safeParse("𠮷".repeat(50)).success).toBe(true);
    expect(firstError(displayNameSchema.safeParse("𠮷".repeat(51)))).toBe(tooLong);
  });

  it("長さは、前後の空白を取った後に数える", () => {
    expect(displayNameSchema.safeParse(` ${"あ".repeat(50)} `).success).toBe(true);
  });

  it.each([
    ["AC-AUTH-20 改行", "みさ\nき"],
    ["タブ", "みさ\tき"],
    ["NUL", "みさ\u0000き"],
    ["DEL", "みさ\u007fき"],
    ["行の区切り U+2028", "みさ\u2028き"],
    ["段落の区切り U+2029", "みさ\u2029き"],
    ["向きの指示 U+202A", "みさ\u202aき"],
    ["向きの指示 U+202E", "みさ\u202eき"],
    ["向きの指示 U+2066", "みさ\u2066き"],
    ["向きの指示 U+2069", "みさ\u2069き"],
  ])("%s は使えない", (_label, value) => {
    expect(firstError(displayNameSchema.safeParse(value))).toBe(forbidden);
  });

  // 使えない範囲のすぐ外側の文字。範囲の端を 1 つずらした実装を落とす
  it.each([
    ["U+2027", "みさ\u2027き"],
    ["U+202F", "みさ\u202fき"],
    ["U+2065", "みさ\u2065き"],
    ["U+206A", "みさ\u206aき"],
    ["絵文字", "みさき🍳"],
  ])("%s は使える", (_label, value) => {
    expect(displayNameSchema.safeParse(value).success).toBe(true);
  });

  it("使えない文字があり、しかも長すぎるときは、使えない文字のほうだけを出す", () => {
    const result = displayNameSchema.safeParse(`${"あ".repeat(30)}\n${"あ".repeat(30)}`);
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([forbidden]);
  });
});
