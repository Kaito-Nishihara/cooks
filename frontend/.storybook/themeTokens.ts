/// <reference types="vite/client" />
// 見本帳の説明のページが、globals.css のテーマの値をそのまま読むための道具。
// 値を書き写さないので、テーマを変えると見本帳も変わる(画面の共通仕様の 3.14)
import themeCss from "../src/app/globals.css?raw";

export type ThemeToken = { name: string; value: string };

/** @theme の中の、--<prefix>-<name>: <value>; を並べた順に返す。initial で消す行と、行の高さは除く */
export function themeTokens(prefix: string): ThemeToken[] {
  const theme = themeCss.match(/@theme(?:\s+static)?\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
  const pattern = new RegExp(`--${prefix}-([a-z0-9-]+):\\s*([^;]+);`, "g");
  return [...theme.matchAll(pattern)]
    .map(([, name = "", value = ""]) => ({ name, value: value.trim() }))
    .filter((token) => token.value !== "initial" && !token.name.includes("--"));
}
