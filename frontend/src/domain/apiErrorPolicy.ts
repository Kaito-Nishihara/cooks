// API の失敗を画面にどう出すか(画面の共通仕様の 4.3、4.7)。code だけを見て決める。

// 利用者が自分で直せる失敗と、問い合わせても意味のない失敗。これらには問い合わせ番号を出さない。
// 表にない code は、画面の不具合かもしれないので出す側に倒す
const CODES_WITHOUT_REQUEST_ID: ReadonlySet<string> = new Set([
  "VALIDATION_FAILED",
  "UNAUTHENTICATED",
  "LOGIN_FAILED",
  "FORBIDDEN",
  "NOT_FOUND",
  "EMAIL_TAKEN",
  "REVISION_CONFLICT",
  "LIMIT_EXCEEDED",
  "INVITATION_INVALID",
  "PAYLOAD_TOO_LARGE",
  "LOGIN_LOCKED",
  "NETWORK_ERROR",
  "TIMEOUT",
]);

export function showsRequestId(code: string): boolean {
  return !CODES_WITHOUT_REQUEST_ID.has(code);
}

/**
 * ログインを受け付けない残りの分。retryAfterSeconds を 60 で割って切り上げる(「機能設計: 登録とログイン」の 3.3)。
 * 値がないか、読めないときも、1 分と出す
 */
export function lockedMinutes(retryAfterSeconds: unknown): number {
  if (typeof retryAfterSeconds !== "number" || !Number.isFinite(retryAfterSeconds) || retryAfterSeconds <= 0) return 1;
  return Math.ceil(retryAfterSeconds / 60);
}

/**
 * ログインを断られたときに、フォームかダイアログの中に出す文(「機能設計: 登録とログイン」の 3.3、3.7)。
 * 断られたのではない失敗(503 など)では null を返す
 */
export function loginRejectionMessage(code: string, details: Readonly<Record<string, unknown>> | null): string | null {
  switch (code) {
    case "LOGIN_FAILED":
      // どちらの欄が違うかを示さない。登録されているかを、外から調べられないようにするためである
      return "メールアドレスかパスワードが違います。";
    case "LOGIN_LOCKED":
      return `ログインの失敗が続いたため、あと ${lockedMinutes(details?.retryAfterSeconds)} 分は受け付けません`;
    default:
      return null;
  }
}
