// AC-UI-58 書き出した見本帳の「色」のページに、画面の共通仕様の 3.1 の色の名前がすべて出る
import { expect, test } from "@playwright/test";

// 期待する名前は、仕様の 3.1 の表から書き写した。globals.css から読むと、両方が同じ誤りをしても通ってしまう
const colorNames = [
  "washi", "washi-deep", "paper", "ink", "ink-soft", "shu", "shu-deep", "shu-soft",
  "tamago", "tamago-soft", "mitsuba", "mitsuba-soft", "wood", "line", "line-strong",
];

type IndexEntry = { id: string; title: string; type: string };

test("AC-UI-58 見本帳の「色」のページに、3.1 の色の名前がすべて出る", async ({ page, request }) => {
  const index = (await (await request.get("/index.json")).json()) as { entries: Record<string, IndexEntry> };
  const entry = Object.values(index.entries).find((item) => item.title === "テーマ/色" && item.type === "docs");
  expect(entry, "「テーマ/色」のページが見本帳にない").toBeDefined();

  await page.goto(`/iframe.html?id=${encodeURIComponent(entry?.id ?? "")}&viewMode=docs`);
  const list = page.getByRole("list", { name: "色" });
  for (const name of colorNames) {
    await expect(list.getByText(name, { exact: true })).toBeVisible();
  }
});
