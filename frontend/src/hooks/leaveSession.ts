import { forgetCurrentBook } from "@/hooks/currentBookStorage";

/**
 * 今の利用者の内容を捨てて移る。今開いているレシピ帳の記録を消し、画面を読み込み直す。
 * 読み込み直すのは、取得して持っている内容を、取りこぼしなくすべて捨てるためである。
 * 画面の中で状態だけを「ログインしていない」に変えると、会員の画面の枠が先にログインの画面へ移してしまう
 */
export function leaveSession(destination = "/"): void {
  forgetCurrentBook();
  window.location.assign(destination);
}
