// 今開いているレシピ帳の識別子の記録(画面の共通仕様の 3.10)。
// localStorage に書いてよいのは、この 1 つだけである(frontend/CLAUDE.md)。読み書きはレシピ帳の機能で足す
export const CURRENT_BOOK_STORAGE_KEY = "rb.currentBookId";

/** ログアウトしたときに消す。同じブラウザを次に使う人に、前の人のレシピ帳を開かせないためである */
export function forgetCurrentBook(): void {
  try {
    window.localStorage.removeItem(CURRENT_BOOK_STORAGE_KEY);
  } catch {
    // 保存領域を使えない設定のブラウザでは、もともと書けていないので、消すものもない
  }
}
