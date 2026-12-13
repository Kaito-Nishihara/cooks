// ログイン、登録、パスワードの変更の入力欄のスキーマ(「機能設計: 登録とログイン」の 4.1)。
// 項目名は API の入力の JSON と同じにし、文は auth-service と同じにする。食い違ったときは auth-service が正しい。
import { z } from "zod";

// 制御文字(改行、タブを含む)
const CONTROL_CHARS = /\p{Cc}/u;

// HTML の type="email" の形に、@ の前の長さと、@ の後ろに . が要ることを足したもの(4.1)
const EMAIL_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

const PASSWORD_MAX_BYTES = 72;
const PASSWORD_MIN_LENGTH = 12;

/** 長さは、auth-service と同じく NFKC で正規化した後に数える。送る値は正規化しない */
function normalizedPassword(value: string): string {
  return value.normalize("NFKC");
}

/** 文字の数は Unicode の符号位置で数える。length は「𠮷」を 2 と数えるので使わない */
function codePointLength(value: string): number {
  return [...value].length;
}

export const emailSchema = z
  .string()
  .trim()
  .min(1, { error: "メールアドレスを入れてください。", abort: true })
  .max(254, { error: "254 文字までで入れてください。", abort: true })
  .regex(EMAIL_PATTERN, { error: "メールアドレスの形が正しくありません。半角の英数字と記号で入れてください。" });

/**
 * パスワードの検証。誤りが複数あるときに画面が出すのは最初の 1 つなので、4.1 の表の順(ない、使えない文字、短い、長い)で並べる。
 * 前後の空白は取らない。空白もパスワードの一部である
 */
function passwordSchema({ requiresMinLength }: { requiresMinLength: boolean }) {
  const base = z
    .string()
    .min(1, { error: "パスワードを入れてください。", abort: true })
    .refine((value) => !CONTROL_CHARS.test(value), { error: "使えない文字が入っています。", abort: true });
  const withMin = requiresMinLength
    ? base.refine((value) => codePointLength(normalizedPassword(value)) >= PASSWORD_MIN_LENGTH, {
        error: "12 文字以上で入れてください。",
        abort: true,
      })
    : base;
  return withMin.refine((value) => new TextEncoder().encode(normalizedPassword(value)).length <= PASSWORD_MAX_BYTES, {
    error: "パスワードが長すぎます。半角なら 72 文字、全角なら 24 文字までを目安に短くしてください。",
  });
}

/** ログインと今のパスワード。長さの下限を確かめない。下限を後から変えても、前に登録した人がログインできるようにするためである */
export const currentPasswordSchema = passwordSchema({ requiresMinLength: false });

/** 登録と新しいパスワード。12 文字以上 */
export const newPasswordSchema = passwordSchema({ requiresMinLength: true });

// 表示名に使えない文字。制御文字(改行、タブを含む)、行と段落の区切り、文字の向きを変える指示(4.1)
const DISPLAY_NAME_FORBIDDEN = /[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]/u;
const DISPLAY_NAME_MAX_LENGTH = 50;

/**
 * 表示名。NFC で正規化してから前後の空白を取り、検証する(4.1 の処理の順)。
 * NFKC にしないのは、利用者が全角で付けた名前を半角へ変えないためである
 */
export const displayNameSchema = z
  .string()
  .normalize("NFC")
  .trim()
  .min(1, { error: "表示名を入れてください。", abort: true })
  .refine((value) => !DISPLAY_NAME_FORBIDDEN.test(value), {
    error: "使えない文字が入っています。改行などを取り除いてください。",
    abort: true,
  })
  .refine((value) => codePointLength(value) <= DISPLAY_NAME_MAX_LENGTH, { error: "50 文字までで入れてください。" });

export const loginFormSchema = z.object({
  email: emailSchema,
  password: currentPasswordSchema,
});

export type LoginForm = z.input<typeof loginFormSchema>;

/** ログインし直すダイアログ。メールアドレスは書き換えられないので、検証するのはパスワードだけである */
export const reLoginFormSchema = z.object({ password: currentPasswordSchema });

/** 欄の並びは画面の上からの順にする。送信のときに、最初の誤りの欄へフォーカスを移すためである */
export const registerFormSchema = z.object({
  displayName: displayNameSchema,
  email: emailSchema,
  password: newPasswordSchema,
});

export type RegisterForm = z.input<typeof registerFormSchema>;

/** 今のパスワードは、ログインと同じく長さの下限を確かめない */
export const changePasswordFormSchema = z.object({
  currentPassword: currentPasswordSchema,
  newPassword: newPasswordSchema,
});

export type ChangePasswordForm = z.input<typeof changePasswordFormSchema>;
