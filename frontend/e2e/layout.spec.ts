// ヘッダー、フッター、本文へ移動のリンクを確かめる(画面の共通仕様の 3.5、3.11、「画面設計: 画面の一覧と遷移」の 3.4)。
import { expect, test, type Page } from "@playwright/test";
import { mockSession } from "./support/session";

const pagePaths = ["/", "/login", "/register", "/nai-page"];

test.describe("ログインしていないとき", () => {
  test.beforeEach(async ({ page }) => {
    await mockSession(page, "signedOut");
  });

  test("AC-UI-18 / を開くと、レシピの一覧が出て、ヘッダーに「ログイン」と「登録」が出る。/login へは移らない", async ({ page }) => {
    await page.goto("/");
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: "ログイン" })).toBeVisible();
    await expect(header.getByRole("link", { name: "登録" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "おうちレシピ帖" })).toBeVisible();
    await expect(page).toHaveURL("/");
  });

  test("AC-NAV-10 / のヘッダーに「レシピ」「今日の献立」「ログイン」「登録」が出る", async ({ page }) => {
    await page.goto("/");
    const header = page.getByRole("banner");
    for (const name of ["レシピ", "今日の献立", "ログイン", "登録"]) {
      await expect(header.getByRole("link", { name, exact: true })).toBeVisible();
    }
    await expect(header.getByRole("combobox")).toHaveCount(0);
  });

  test("AC-UI-02 幅 1,440px でレシピ一覧を開くと、本文の幅が 1,080px である", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const box = await page.getByRole("main").boundingBox();
    expect(box?.width).toBe(1080);
  });

  test("AC-UI-03 幅 819px で「メニュー」のボタンが出て、820px では出ず、「レシピ」のリンクが並ぶ", async ({ page }) => {
    const header = page.getByRole("banner");
    await page.setViewportSize({ width: 819, height: 800 });
    await page.goto("/");
    await expect(header.getByRole("button", { name: "メニュー" })).toBeVisible();
    await expect(header.getByRole("link", { name: "レシピ", exact: true })).toBeHidden();

    await page.setViewportSize({ width: 820, height: 800 });
    await expect(header.getByRole("button", { name: "メニュー" })).toBeHidden();
    await expect(header.getByRole("link", { name: "レシピ", exact: true })).toBeVisible();
  });

  for (const path of pagePaths) {
    test(`AC-UI-05 ${path} のフッターに成分表の出典が出る`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("contentinfo")).toHaveText("日本食品標準成分表(八訂)増補2023年から引用");
    });
  }

  test("AC-UI-08 Tab キーを 1 回押すと「本文へ移動」が見え、Enter キーでフォーカスが <main> へ移る", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "本文へ移動" });
    await expect(skipLink).toBeFocused();
    const box = await skipLink.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);

    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
  });

  test("AC-UI-10 Tab キーでボタンにフォーカスを移すと、幅 2px 以上の輪郭が出る", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    const menuButton = page.getByRole("button", { name: "メニュー" });
    await tabUntilFocused(page, menuButton);
    const outline = await menuButton.evaluate((element) => {
      const style = getComputedStyle(element);
      return { width: parseFloat(style.outlineWidth), style: style.outlineStyle };
    });
    expect(outline.style).not.toBe("none");
    expect(outline.width).toBeGreaterThanOrEqual(2);
  });

  for (const width of [360, 1440]) {
    for (const path of pagePaths) {
      test(`AC-UI-14 幅 ${width}px の ${path} で、操作できる要素の押せる範囲が縦横とも 44px 以上である`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        // 狭い画面では、枠を開いてから測る
        if (width === 360) await page.getByRole("button", { name: "メニュー" }).click();
        await expect(page.getByRole("banner").getByRole("link", { name: "ログイン" })).toBeVisible();
        expect(await smallTargets(page)).toEqual([]);
      });
    }
  }

  test("AC-NAV-14 幅 360px で「メニュー」を開いて Esc キーを押すと、枠が閉じ、フォーカスが「メニュー」のボタンにある", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    const menuButton = page.getByRole("button", { name: "メニュー" });
    await menuButton.click();
    await expect(page.getByRole("button", { name: "閉じる" })).toHaveAttribute("aria-expanded", "true");
    await page.getByRole("banner").getByRole("link", { name: "レシピ", exact: true }).focus();

    await page.keyboard.press("Escape");
    await expect(menuButton).toBeFocused();
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("banner").getByRole("link", { name: "レシピ", exact: true })).toBeHidden();
  });

  test("ヘッダーの「ログイン」のリンク先に、今のパスが next として入る", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/nai-page?a=1");
    await expect(page.getByRole("banner").getByRole("link", { name: "ログイン" })).toHaveAttribute(
      "href",
      "/login?next=%2Fnai-page%3Fa%3D1",
    );
  });

  test("レシピ一覧では「レシピ」に aria-current が付き、「今日の献立」には付かない", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: "レシピ", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(header.getByRole("link", { name: "今日の献立" })).not.toHaveAttribute("aria-current", "page");
  });
});

test("ログインしているときは、ヘッダーに表示名が出て、「ログイン」と「登録」が出ない", async ({ page }) => {
  await mockSession(page, "signedIn");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const header = page.getByRole("banner");
  // 狭い画面の枠の中にも同じものがあるので、見えているものだけを見る
  await expect(header.getByText("みさき").filter({ visible: true })).toBeVisible();
  await expect(header.getByRole("link", { name: "ログイン" })).toHaveCount(0);
});

test("AC-UI-19 GET /api/me が 503 を返す状態で / を開くと、レシピの一覧が出て、ヘッダーに確かめられないことが出る", async ({ page }) => {
  await mockSession(page, "unavailable");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "おうちレシピ帖" })).toBeVisible();
  // 1 秒後と 2 秒後にやり直してから、確かめられない状態になる
  await expect(page.getByRole("banner").getByText("ログインの状態を確かめられません").filter({ visible: true })).toBeVisible({
    timeout: 10_000,
  });
  await expect(page.getByRole("banner").getByRole("button", { name: "もう一度" })).toBeVisible();
});

async function tabUntilFocused(page: Page, target: ReturnType<Page["getByRole"]>): Promise<void> {
  for (let count = 0; count < 10; count += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error("Tab キーを 10 回押しても、フォーカスが届かない");
}

/** 見えている、操作できる要素のうち、44px に満たないもの。文の中のリンクは除く(AC-UI-14) */
async function smallTargets(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea")]
      .filter((element) => element.closest("p") === null)
      // チェックボックスは、見出しごと押せる。押せる範囲は、包んでいる label の大きさで測る
      .map((element) => {
        const target = element instanceof HTMLInputElement && element.type === "checkbox" ? (element.closest("label") ?? element) : element;
        return { element, rect: target.getBoundingClientRect() };
      })
      // 隠れているもの(閉じた枠の中、フォーカスが来るまでの「本文へ移動」)は数えない
      .filter(({ rect }) => rect.width > 1 && rect.height > 1)
      .filter(({ rect }) => rect.width < 44 || rect.height < 44)
      .map(({ element, rect }) => `${element.textContent?.trim()} ${rect.width}x${rect.height}`),
  );
}
