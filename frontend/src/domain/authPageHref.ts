// ヘッダーの「ログイン」「登録」のリンク先(「画面設計: 画面の一覧と遷移」の 3.5)。
// ログインした後に、今の画面へ戻れるように、今のパスとクエリを next に入れる。
// フラグメントは next に入れない。秘密の値を運ぶことがあり、クエリに入れるとサーバーへ送られるためである。

export type AuthPage = "/login" | "/register";

const AUTH_PAGES: readonly string[] = ["/login", "/register"];

/**
 * @param pathname 今のパス。例: "/recipes/oyakodon"
 * @param search 今のクエリ。"?" から始まる文字列か、空の文字列
 */
export function authPageHref(page: AuthPage, pathname: string, search: string): string {
  // ログインと登録の画面の上では、戻る先を入れ子にしない。レシピ一覧は、next がないときの戻り先と同じである
  if (pathname === "/" || AUTH_PAGES.includes(pathname)) return page;
  return `${page}?next=${encodeURIComponent(pathname + search)}`;
}
