// 骨組みの段階で、書き出した画面に共通する決まりを確かめる。
// 対象は、今ある画面(レシピ一覧の枠、ログイン、見つからないページ)である。
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { mockSession } from "./support/session";

test.beforeEach(async ({ page }) => {
  await mockSession(page, "signedOut");
});

const pages = [
  { path: "/", heading: "おうちレシピ帖", title: "おうちレシピ帖" },
  { path: "/login", heading: "ログイン", title: "ログイン | おうちレシピ帖" },
  { path: "/register", heading: "登録", title: "登録 | おうちレシピ帖" },
  { path: "/nai-page", heading: "ページが見つかりません", title: "ページが見つかりません | おうちレシピ帖" },
];

for (const page of pages) {
  test.describe(`${page.path} を開いたとき`, () => {
    test("AC-UI-13 html の lang が ja で、h1 が 1 つである", async ({ page: browser }) => {
      await browser.goto(page.path);
      await expect(browser.locator("html")).toHaveAttribute("lang", "ja");
      await expect(browser.locator("h1")).toHaveCount(1);
      await expect(browser.getByRole("heading", { level: 1, name: page.heading })).toBeVisible();
    });

    test("AC-NAV-02 タブの題が、画面の一覧の表のとおりである", async ({ page: browser }) => {
      await browser.goto(page.path);
      await expect(browser).toHaveTitle(page.title);
    });

    test("AC-UI-01 幅 360px で、ページの横幅が 360px を超えない", async ({ page: browser }) => {
      await browser.setViewportSize({ width: 360, height: 740 });
      await browser.goto(page.path);
      const scrollWidth = await browser.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(360);
    });

    test("AC-UI-07 axe の検査で、WCAG 2.2 の A と AA の違反が 0 件である", async ({ page: browser }) => {
      await browser.goto(page.path);
      const result = await new AxeBuilder({ page: browser })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(result.violations).toEqual([]);
    });
  });
}

test("AC-NAV-44 見つからないページの「レシピ一覧へ」を押すと、/ へ移る", async ({ page }) => {
  await page.goto("/nai-page");
  await page.getByRole("link", { name: "レシピ一覧へ" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1, name: "おうちレシピ帖" })).toBeVisible();
});
