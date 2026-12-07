"use client";

// 今の URL のクエリを読む。
// useSearchParams は、静的な書き出しでは Suspense で包む必要があり、ヘッダーのように全画面に置く部品では扱いにくい。
// 画面を移ると usePathname が変わって描き直されるので、そのたびに location から読めば足りる。
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  // ブラウザの「戻る」「進む」でクエリだけが変わったときにも、描き直す
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

export function useLocationSearch(): string {
  return useSyncExternalStore(
    subscribe,
    () => window.location.search,
    // 書き出すときは URL がないので、クエリなしとして描く
    () => "",
  );
}
