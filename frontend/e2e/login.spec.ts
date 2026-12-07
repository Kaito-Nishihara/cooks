// ログインの画面(「機能設計: 登録とログイン」の 3.3、3.4、画面の共通仕様の 3.8、3.9)。
// API の応答は差し替える。本物の auth-service につないだ確かめは、kind の上で行う(#49)。
import { expect, test, type Page } from "@playwright/test";
import { apiError, mockAuth } from "./support/auth";

const password = "ながいあいことばをつかう2026";

async function fillAndSubmit(page: Page, email: string, pass: string): Promise<void> {
  await page.getByRole("textbox", { name: /メールアドレス/ }).fill(email);
  await page.getByRole("textbox", { name: "パスワード 必須", exact: true }).fill(pass);
  await page.getByRole("button", { name: "ログインする" }).click();
}

test.describe("入力の検証", () => {
  test("AC-UI-48 開いた直後の、まだ触れていないフォームに、エラーの文が 1 つも出ていない", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/login");
    await expect(page.getByRole("button", { name: "ログインする" })).toBeVisible();
    await expect(page.locator("[aria-invalid=true]")).toHaveCount(0);
    // Next.js が置く、画面の移りを読み上げる要素(role="alert")は数えない
    await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  });

  test("AC-UI-46 メールアドレスを空のまま送信を押すと、欄の下にエラーが出て aria-invalid が true になり、要求が送られない", async ({ page }) => {
    const requests = await mockAuth(page, {});
    await page.goto("/login");
    await page.getByRole("textbox", { name: "パスワード 必須", exact: true }).fill(password);
    await page.getByRole("button", { name: "ログインする" }).click();
    const email = page.getByRole("textbox", { name: /メールアドレス/ });
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(email).toHaveAccessibleDescription("メールアドレスを入れてください。");
    expect(requests).toHaveLength(0);
  });

  test("AC-UI-47 2 つの欄に誤りがある状態で送信を押すと、上にあるほうの欄にフォーカスが移る", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/login");
    await page.getByRole("button", { name: "ログインする" }).click();
    await expect(page.getByRole("textbox", { name: /メールアドレス/ })).toBeFocused();
    await expect(page.getByRole("textbox", { name: "パスワード 必須", exact: true })).toHaveAttribute("aria-invalid", "true");
  });

  test("欄を離れたときに、その欄だけを検証する", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/login");
    await page.getByRole("textbox", { name: /メールアドレス/ }).fill("ｍｉｓａｋｉ＠ｅｘａｍｐｌｅ．ｃｏｍ");
    await page.getByRole("textbox", { name: "パスワード 必須", exact: true }).focus();
    await expect(page.getByText("メールアドレスの形が正しくありません。半角の英数字と記号で入れてください。")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "パスワード 必須", exact: true })).not.toHaveAttribute("aria-invalid");
  });

  test("AC-UI-50 送信のボタンを続けて 2 回押すと、要求は 1 回だけ送られる", async ({ page }) => {
    const requests = await mockAuth(page, { login: { status: 200, delayMs: 500 } });
    await page.goto("/login");
    await page.getByRole("textbox", { name: /メールアドレス/ }).fill("misaki@example.com");
    await page.getByRole("textbox", { name: "パスワード 必須", exact: true }).fill(password);
    await page.getByRole("button", { name: "ログインする" }).dblclick();
    await expect(page).toHaveURL("/");
    expect(requests).toHaveLength(1);
  });

  test("AC-UI-49 API が VALIDATION_FAILED と email の誤りを返すと、メールアドレスの欄の下にその文が出る", async ({ page }) => {
    await mockAuth(page, {
      login: apiError(400, "VALIDATION_FAILED", "入力に誤りがあります。", {
        fields: [{ path: "email", code: "INVALID_FORMAT", message: "形が正しくありません。" }],
      }),
    });
    await page.goto("/login");
    await fillAndSubmit(page, "misaki@example.com", password);
    await expect(page.getByRole("textbox", { name: /メールアドレス/ })).toHaveAccessibleDescription("形が正しくありません。");
  });
});

test.describe("ログインの結果", () => {
  test("AC-UI-16 /login?next=%2Fmenu でログインすると、/menu へ移る", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/login?next=%2Fmenu");
    await fillAndSubmit(page, "misaki@example.com", password);
    await expect(page).toHaveURL("/menu");
  });

  for (const next of ["https%3A%2F%2Fexample.com", "%2F%2Fexample.com"]) {
    test(`AC-UI-17 /login?next=${next} でログインすると、/ へ移る`, async ({ page }) => {
      await mockAuth(page, {});
      await page.goto(`/login?next=${next}`);
      await fillAndSubmit(page, "misaki@example.com", password);
      await expect(page).toHaveURL("/");
    });
  }

  test("AC-NAV-28 ログインした後に「戻る」を押しても、/login に戻らない", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/");
    await page.goto("/login?next=%2Fmenu");
    await fillAndSubmit(page, "misaki@example.com", password);
    await expect(page).toHaveURL("/menu");
    await page.goBack();
    await expect(page).toHaveURL("/");
  });

  test("AC-AUTH-57 誤ったパスワードでは、フォームの上に文が出て、メールアドレスが残り、パスワードが空でフォーカスがある", async ({ page }) => {
    await mockAuth(page, { login: apiError(401, "LOGIN_FAILED", "メールアドレスかパスワードが違います。") });
    await page.goto("/login");
    await fillAndSubmit(page, "misaki@example.com", "まちがったあいことば");
    await expect(page.getByRole("alert").filter({ hasText: "メールアドレスかパスワードが違います。" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: /メールアドレス/ })).toHaveValue("misaki@example.com");
    const passwordField = page.getByRole("textbox", { name: "パスワード 必須", exact: true });
    await expect(passwordField).toHaveValue("");
    await expect(passwordField).toBeFocused();
  });

  for (const [seconds, minutes] of [
    [841, 15],
    [1, 1],
  ]) {
    test(`AC-AUTH-${seconds === 841 ? "58" : "59"} LOGIN_LOCKED と retryAfterSeconds: ${seconds} で「あと ${minutes} 分」と出る`, async ({ page }) => {
      await mockAuth(page, {
        login: apiError(429, "LOGIN_LOCKED", "受け付けません。", { retryAfterSeconds: seconds }),
      });
      await page.goto("/login");
      await fillAndSubmit(page, "misaki@example.com", password);
      await expect(page.getByRole("alert").filter({ hasText: `あと ${minutes} 分は受け付けません` })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "パスワード 必須", exact: true })).toHaveValue("");
    });
  }

  test("AC-AUTH-63 ログインの API が 503 を返すと、通知が出て、メールアドレスが残り、画面を移らない", async ({ page }) => {
    await mockAuth(page, { login: { status: 503, contentType: "text/html", body: "<html>Service Unavailable</html>" } });
    await page.goto("/login");
    await fillAndSubmit(page, "misaki@example.com", password);
    await expect(page.getByRole("alert").filter({ hasText: "今、この機能を使えません" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: /メールアドレス/ })).toHaveValue("misaki@example.com");
    await expect(page).toHaveURL("/login");
  });

  test("AC-AUTH-61 ログインした状態で /login?next=%2Fmenu を開くと、/menu へ移る", async ({ page }) => {
    await mockAuth(page, { signedIn: true });
    await page.goto("/login?next=%2Fmenu");
    await expect(page).toHaveURL("/menu");
  });
});

test.describe("画面の部品", () => {
  test("AC-AUTH-60 「パスワードを表示する」を付けると type が text になり、外すと password に戻る", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/login");
    const passwordField = page.getByRole("textbox", { name: "パスワード 必須", exact: true });
    const toggle = page.getByRole("checkbox", { name: "パスワードを表示する" });
    await expect(passwordField).toHaveAttribute("type", "password");
    await toggle.check();
    await expect(passwordField).toHaveAttribute("type", "text");
    await toggle.uncheck();
    await expect(passwordField).toHaveAttribute("type", "password");
  });

  test("「登録する」のリンクは、next とフラグメントを引き継ぐ", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/login?next=%2Finvite#T");
    await expect(page.getByRole("link", { name: "登録する" })).toHaveAttribute("href", "/register?next=%2Finvite#T");
    await expect(page.getByRole("status").filter({ hasText: "招待を受けるには" })).toBeVisible();
  });
});
