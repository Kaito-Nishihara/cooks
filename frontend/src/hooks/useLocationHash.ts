"use client";

// 今の URL のフラグメント("#" から始まる文字列)を読む。
// ログインと登録の後に、招待の文字列のようなフラグメントを、移る先へそのまま付けるために使う(画面の共通仕様の 3.9)。
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function useLocationHash(): string {
  return useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    // 書き出すときは URL がないので、フラグメントなしとして描く
    () => "",
  );
}
