// 通知とダイアログの動きを、書き出した見本帳で確かめる(画面の共通仕様の 3.6)。
// 時間は page.clock で進め、実際には待たない。
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

type IndexEntry = { id: string; title: string; name: string; type: string };

async function openStory(page: Page, request: APIRequestContext, title: string, name: string): Promise<void> {
  const index = (await (await request.get("/index.json")).json()) as { entries: Record<string, IndexEntry> };
  const entry = Object.values(index.entries).find((item) => item.type === "story" && item.title === title && item.name === name);
  expect(entry, `${title} の「${name}」が見本帳にない`).toBeDefined();
  await page.goto(`/iframe.html?id=${encodeURIComponent(entry?.id ?? "")}&viewMode=story`);
}

test.describe("通知", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
  });

  test("AC-UI-45 成功の通知は 5 秒後に消える", async ({ page, request }) => {
    await openStory(page, request, "部品/Toast", "成功");
    await expect(page.getByRole("status")).toContainText("親子丼を、夕食に足しました");
    await page.clock.runFor(4_900);
    await expect(page.getByText("親子丼を、夕食に足しました")).toBeVisible();
    await page.clock.runFor(200);
    await expect(page.getByText("閉じました")).toBeVisible();
  });

  test("AC-UI-45 エラーの通知は 6 秒後にも出ている", async ({ page, request }) => {
    await openStory(page, request, "部品/Toast", "エラー");
    await expect(page.getByRole("alert")).toContainText("保存できませんでした。");
    await page.clock.runFor(6_000);
    await expect(page.getByRole("alert")).toContainText("保存できませんでした。");
  });

  test("マウスが載っている間は、5 秒を数えない", async ({ page, request }) => {
    await openStory(page, request, "部品/Toast", "成功");
    await page.getByRole("status").hover();
    await page.clock.runFor(10_000);
    await expect(page.getByText("親子丼を、夕食に足しました")).toBeVisible();
    await page.mouse.move(0, 0);
    await page.clock.runFor(5_100);
    await expect(page.getByText("閉じました")).toBeVisible();
  });

  test("閉じるボタンで、エラーの通知を閉じられる", async ({ page, request }) => {
    await openStory(page, request, "部品/Toast", "エラー");
    await page.getByRole("button", { name: "通知を閉じる" }).click();
    await expect(page.getByText("閉じました")).toBeVisible();
  });
});

test.describe("ダイアログ", () => {
  test("開くと、フォーカスが中の最初のボタンに移り、Tab キーを 10 回押しても外へ出ない", async ({ page, request }) => {
    await openStory(page, request, "部品/Dialog", "開いている");
    const dialog = page.getByRole("dialog", { name: "ほかの人が先に変更しました" });
    await expect(dialog.getByRole("button", { name: "相手の内容を読み込む" })).toBeFocused();
    for (let count = 0; count < 10; count += 1) {
      await page.keyboard.press("Tab");
      expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
    }
  });

  test("Esc キーで閉じ、フォーカスが開いたボタンへ戻る", async ({ page, request }) => {
    await openStory(page, request, "部品/Dialog", "閉じている");
    const opener = page.getByRole("button", { name: "ダイアログを開く" });
    await opener.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("枠の外を押すと閉じる", async ({ page, request }) => {
    await openStory(page, request, "部品/Dialog", "開いている");
    await page.mouse.click(5, 5);
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});
