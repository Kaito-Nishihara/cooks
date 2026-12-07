// 書き出した見本帳で、共通の部品の見本を開いて確かめる(画面の共通仕様の 3.6、3.8、3.11)。
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

type IndexEntry = { id: string; title: string; name: string; type: string };

async function stories(request: APIRequestContext): Promise<IndexEntry[]> {
  const index = (await (await request.get("/index.json")).json()) as { entries: Record<string, IndexEntry> };
  return Object.values(index.entries).filter((entry) => entry.type === "story" && entry.title.startsWith("部品/"));
}

async function openStory(page: Page, request: APIRequestContext, title: string, name: string): Promise<void> {
  const entry = (await stories(request)).find((item) => item.title === title && item.name === name);
  expect(entry, `${title} の「${name}」が見本帳にない`).toBeDefined();
  await page.goto(`/iframe.html?id=${encodeURIComponent(entry?.id ?? "")}&viewMode=story`);
}

test("AC-UI-07 部品の見本のどれにも、axe の検査で WCAG 2.2 の A と AA の違反がない", async ({ page, request }) => {
  const entries = await stories(request);
  expect(entries.length).toBeGreaterThan(0);
  for (const entry of entries) {
    await page.goto(`/iframe.html?id=${encodeURIComponent(entry.id)}&viewMode=story`);
    await page.locator("#storybook-root > *").first().waitFor();
    const result = await new AxeBuilder({ page })
      .include("#storybook-root")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(result.violations, `${entry.title} の「${entry.name}」`).toEqual([]);
  }
});

test("エラーがある入力欄は、aria-invalid が true で、エラーの文が欄の説明として読まれる", async ({ page, request }) => {
  await openStory(page, request, "部品/TextField", "エラーがある");
  const field = page.getByRole("textbox", { name: "メールアドレス" });
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription("メールアドレスの形が正しくありません。半角の英数字と記号で入れてください。");
});

test("補足のある入力欄は、補足が欄の説明として読まれ、エラーがないときは aria-invalid を付けない", async ({ page, request }) => {
  await openStory(page, request, "部品/TextField", "必須と補足");
  const field = page.getByRole("textbox", { name: /表示名/ });
  await expect(field).not.toHaveAttribute("aria-invalid");
  await expect(field).toHaveAttribute("aria-required", "true");
  await expect(field).toHaveAccessibleDescription("50 文字まで。レシピ帳のメンバーに表示されます");
});

test("エラーの知らせは alert、ほかの知らせは status として読まれ、種類を語でも示す", async ({ page, request }) => {
  await openStory(page, request, "部品/Notice", "エラー");
  await expect(page.getByRole("alert")).toContainText("エラー");
  await openStory(page, request, "部品/Notice", "注意");
  await expect(page.getByRole("status")).toContainText("注意");
});

test("チェックボックスは、見出しを押しても付け外しできる", async ({ page, request }) => {
  await openStory(page, request, "部品/Checkbox", "付いていない");
  const checkbox = page.getByRole("checkbox", { name: "パスワードを表示する" });
  await page.getByText("パスワードを表示する").click();
  await expect(checkbox).toBeChecked();
});
