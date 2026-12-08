// ヘッダーの利用者のメニューとログアウト(「機能設計: 登録とログイン」の 3.6、画面の共通仕様の 3.5、3.9)。
// API の応答は差し替える。本物の auth-service につないだ確かめは、kind の上で行う(#49)。
import { expect, test, type Page } from "@playwright/test";
import { apiError, mockAuth } from "./support/auth";

const wide = { width: 1280, height: 800 };
const narrow = { width: 360, height: 740 };

function userMenuButton(page: Page) {
  return page.getByRole("banner").getByRole("button", { name: "みさき" });
}

async function logoutFromMenu(page: Page): Promise<void> {
  await userMenuButton(page).click();
  await page.getByRole("banner").getByRole("button", { name: "ログアウト" }).filter({ visible: true }).click();
}

async function expectSignedOutHeader(page: Page): Promise<void> {
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "ログイン", exact: true }).filter({ visible: true })).toBeVisible();
  await expect(header.getByRole("link", { name: "登録", exact: true }).filter({ visible: true })).toBeVisible();
}

test.describe("ログアウト", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(wide);
  });

  test("AC-AUTH-69 「ログアウト」を押すと、確認のダイアログが出ずに / へ移り、ヘッダーに「ログイン」と「登録」が出る", async ({ page }) => {
    const requests = await mockAuth(page, { signedIn: true });
    await page.goto("/account");
    await logoutFromMenu(page);
    await expect(page).toHaveURL("/");
    await expectSignedOutHeader(page);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(requests.map((request) => new URL(request.url()).pathname)).toEqual(["/api/auth/logout"]);
  });

  test("AC-UI-22 ログアウトすると / へ移り、localStorage の rb.currentBookId がなくなっている", async ({ page }) => {
    await mockAuth(page, { signedIn: true });
    await page.goto("/account");
    await page.evaluate(() => window.localStorage.setItem("rb.currentBookId", "b1"));
    await logoutFromMenu(page);
    await expect(page).toHaveURL("/");
    await expectSignedOutHeader(page);
    expect(await page.evaluate(() => window.localStorage.getItem("rb.currentBookId"))).toBeNull();
  });

  test("AC-AUTH-70 ログアウトの API が 503 を返すと、通知が出て、画面を移らず、ヘッダーに表示名が出たままである", async ({ page }) => {
    await mockAuth(page, { signedIn: true, logout: { status: 503, contentType: "text/html", body: "<html>Service Unavailable</html>" } });
    await page.goto("/account");
    await page.evaluate(() => window.localStorage.setItem("rb.currentBookId", "b1"));
    await logoutFromMenu(page);
    await expect(page.getByRole("alert").filter({ hasText: "ログアウトできませんでした" })).toBeVisible();
    await expect(page).toHaveURL("/account");
    await expect(userMenuButton(page)).toBeVisible();
    // 失敗のときは、持っている内容も変えない
    expect(await page.evaluate(() => window.localStorage.getItem("rb.currentBookId"))).toBe("b1");
  });

  test("AC-AUTH-71 ログアウトの API が 401 と UNAUTHENTICATED を返すと、ダイアログが出ずに / へ移り、ヘッダーに「ログイン」と「登録」が出る", async ({ page }) => {
    await mockAuth(page, { signedIn: true, logout: apiError(401, "UNAUTHENTICATED", "ログインが必要です。") });
    await page.goto("/account");
    await logoutFromMenu(page);
    await expect(page).toHaveURL("/");
    await expectSignedOutHeader(page);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("401 でも UNAUTHENTICATED でない code なら、失敗として扱い、画面を移らない", async ({ page }) => {
    await mockAuth(page, { signedIn: true, logout: apiError(401, "LOGIN_FAILED", "違います。") });
    await page.goto("/account");
    await logoutFromMenu(page);
    await expect(page.getByRole("alert").filter({ hasText: "ログアウトできませんでした" })).toBeVisible();
    await expect(page).toHaveURL("/account");
  });

  test("応答が返るまで「ログアウト」を処理中にし、続けて押しても要求は 1 回だけ送る", async ({ page }) => {
    const requests = await mockAuth(page, { signedIn: true, logout: { status: 204, delayMs: 500 } });
    await page.goto("/account");
    await userMenuButton(page).click();
    const logoutButton = page.getByRole("banner").getByRole("button", { name: "ログアウト" }).filter({ visible: true });
    await logoutButton.click();
    await expect(logoutButton).toHaveAttribute("aria-busy", "true");
    await logoutButton.click();
    await expect(page).toHaveURL("/");
    expect(requests).toHaveLength(1);
  });
});

test.describe("利用者のメニュー", () => {
  test("幅 820px 以上では、表示名を押すと「レシピ帳の設定」「アカウント」「ログアウト」の順に出る", async ({ page }) => {
    await page.setViewportSize(wide);
    await mockAuth(page, { signedIn: true });
    await page.goto("/");
    const button = userMenuButton(page);
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    const panel = page.locator(`#${await button.getAttribute("aria-controls")}`);
    await expect(panel.getByRole("listitem")).toHaveText(["レシピ帳の設定", "アカウント", "ログアウト"]);
    await expect(panel.getByRole("link", { name: "レシピ帳の設定" })).toHaveAttribute("href", "/book");
    await expect(panel.getByRole("link", { name: "アカウント" })).toHaveAttribute("href", "/account");
  });

  test("アカウントの画面では、メニューの「アカウント」に aria-current が付く", async ({ page }) => {
    await page.setViewportSize(wide);
    await mockAuth(page, { signedIn: true });
    await page.goto("/account");
    await userMenuButton(page).click();
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: "アカウント" }).filter({ visible: true })).toHaveAttribute("aria-current", "page");
    await expect(header.getByRole("link", { name: "レシピ帳の設定" }).filter({ visible: true })).not.toHaveAttribute("aria-current");
  });

  test("Esc キーでメニューを閉じ、フォーカスを表示名のボタンへ戻す", async ({ page }) => {
    await page.setViewportSize(wide);
    await mockAuth(page, { signedIn: true });
    await page.goto("/");
    const button = userMenuButton(page);
    await button.click();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("banner").getByRole("link", { name: "レシピ帳の設定" }).filter({ visible: true })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();
  });

  test("メニューの外を押すと閉じる", async ({ page }) => {
    await page.setViewportSize(wide);
    await mockAuth(page, { signedIn: true });
    await page.goto("/");
    const button = userMenuButton(page);
    await button.click();
    await page.getByRole("main").click();
    await expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("メニューの項目を押して画面を移ると、メニューを閉じる", async ({ page }) => {
    await page.setViewportSize(wide);
    await mockAuth(page, { signedIn: true });
    await page.goto("/");
    const button = userMenuButton(page);
    await button.click();
    await page.getByRole("banner").getByRole("link", { name: "アカウント" }).filter({ visible: true }).click();
    await expect(page).toHaveURL("/account");
    await expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("幅 820px 未満では、「メニュー」の枠の中に、表示名と 3 つの項目をたたまずに並べ、そこからログアウトできる", async ({ page }) => {
    await page.setViewportSize(narrow);
    await mockAuth(page, { signedIn: true });
    await page.goto("/account");
    const header = page.getByRole("banner");
    await header.getByRole("button", { name: "メニュー" }).click();
    await expect(header.getByText("みさき").filter({ visible: true })).toBeVisible();
    // 開く操作を 2 回重ねない。表示名は押して開くボタンにしない
    await expect(header.getByRole("button", { name: "みさき" }).filter({ visible: true })).toHaveCount(0);
    await expect(header.getByRole("link", { name: "アカウント" }).filter({ visible: true })).toBeVisible();
    await header.getByRole("button", { name: "ログアウト" }).filter({ visible: true }).click();
    await expect(page).toHaveURL("/");
  });
});
