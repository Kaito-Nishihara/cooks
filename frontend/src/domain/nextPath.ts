// ログインと登録の後に移る先(画面の共通仕様の 3.9、「画面設計: 画面の一覧と遷移」の 3.5)。

/**
 * next の値を確かめる。/ で始まり、2 文字目が / でも \ でもないものだけを使う。
 * ほかのサイトへ飛ばすリンクを作られないようにするためである。例: "https://example.com"、"//example.com" は "/" にする
 */
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/")) return "/";
  const second = raw.charAt(1);
  if (second === "/" || second === "\\") return "/";
  return raw;
}

/** 今の URL のクエリ("?next=..." の形)から next を取り出し、確かめた値を返す */
export function nextPathFromSearch(search: string): string {
  return safeNextPath(new URLSearchParams(search).get("next"));
}

/**
 * 移る先の URL。フラグメントは next に入れず、確かめた後のパスの後ろにそのまま付ける。
 * 招待の文字列のような秘密の値を、サーバーへ送られるクエリに入れないためである
 */
export function nextDestination(search: string, hash: string): string {
  return nextPathFromSearch(search) + hash;
}

/** ログインと登録の画面の間を移るリンク。next とフラグメントを引き継ぐ */
export function switchAuthPageHref(page: "/login" | "/register", search: string, hash: string): string {
  const next = new URLSearchParams(search).get("next");
  const query = next ? `?next=${encodeURIComponent(safeNextPath(next))}` : "";
  return `${page}${query}${hash}`;
}

/** 招待を受ける途中かどうか。ログインと登録の画面に、招待の知らせを出すために使う */
export function isInvitationNext(search: string): boolean {
  const path = nextPathFromSearch(search);
  return path === "/invite" || path.startsWith("/invite?");
}
