// 会員の画面の枠(画面の共通仕様の 3.9)と、アカウントの画面(「機能設計: 登録とログイン」の 3.5)。
// API の応答は差し替える。本物の auth-service につないだ確かめは、kind の上で行う(#49)。
// 献立の画面(/menu)はまだないので、枠の動きはアカウントの画面で確かめる。
import { expect, test, type Page } from "@playwright/test";
import { apiError, mockAuth } from "./support/auth";
import { mockSession, testUser } from "./support/session";

const currentPassword = "いまのあいことばをつかう2026";
const newPassword = "あたらしいあいことばをつかう2026";

function fields(page: Page) {
  return {
    current: page.getByRole("textbox", { name: "今のパスワード 必須", exact: true }),
    next: page.getByRole("textbox", { name: "新しいパスワード 必須", exact: true }),
  };
}

async function fillAndSubmit(page: Page, values: { current?: string; next?: string } = {}): Promise<void> {
  const field = fields(page);
  await field.current.fill(values.current ?? currentPassword);
  await field.next.fill(values.next ?? newPassword);
  await page.getByRole("button", { name: "パスワードを変える" }).click();
}

test.describe("会員の画面の枠", () => {
  test("AC-UI-15 ログインしていない状態で開くと、/login?next=%2Faccount へ移る", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/account");
    await expect(page).toHaveURL("/login?next=%2Faccount");
  });

  test("フラグメントは next に入れず、移る先にそのまま付ける", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/account?tab=1#T");
    await expect(page).toHaveURL("/login?next=%2Faccount%3Ftab%3D1#T");
  });

  test("ログインの画面へ移った後に「戻る」を押しても、元の画面には戻らない", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/");
    await page.goto("/account");
    await expect(page).toHaveURL("/login?next=%2Faccount");
    await page.goBack();
    await expect(page).toHaveURL("/");
  });

  test("AC-UI-20 GET /api/me が 503 を返すと、ログインの画面へ移らず、確かめられなかったことと「もう一度」が出る", async ({ page }) => {
    await mockSession(page, "unavailable");
    await page.goto("/account");
    const main = page.getByRole("main");
    // 503 はやり直してから諦めるので、既定より長く待つ
    await expect(main.getByText("ログインの状態を確かめられませんでした")).toBeVisible({ timeout: 10_000 });
    await expect(main.getByRole("button", { name: "もう一度" })).toBeVisible();
    await expect(page).toHaveURL("/account");
    await expect(page.getByRole("heading", { name: "アカウント", level: 1 })).toHaveCount(0);
  });

  test("AC-UI-21 ログインの状態を確かめている間は、/api/me のほかの API を呼ばず、中身を描かない", async ({ page }) => {
    const others: string[] = [];
    page.on("request", (request) => {
      const path = new URL(request.url()).pathname;
      if (path.startsWith("/api/") && path !== "/api/me") others.push(path);
    });
    let answer: () => void = () => {};
    const answered = new Promise<void>((resolve) => (answer = resolve));
    await page.route("**/api/me", async (route) => {
      await answered;
      await route.fulfill({ status: 200, json: testUser });
    });
    await page.goto("/account");
    await expect(page.getByRole("main").locator("[aria-busy=true]")).toBeVisible();
    await expect(page.getByRole("heading", { name: "アカウント", level: 1 })).toHaveCount(0);
    expect(others).toEqual([]);
    answer();
    await expect(page.getByRole("heading", { name: "アカウント", level: 1 })).toBeVisible();
  });
});

test.describe("アカウントの画面", () => {
  test("AC-AUTH-64 表示名とメールアドレスが出て、それを変える入力欄がない", async ({ page }) => {
    await mockAuth(page, { signedIn: true });
    await page.goto("/account");
    await expect(page).toHaveTitle("アカウント | おうちレシピ帖");
    const main = page.getByRole("main");
    await expect(main.getByText("みさき")).toBeVisible();
    await expect(main.getByText("misaki@example.com")).toBeVisible();
    // 入力欄は、パスワードの 2 つだけである
    await expect(main.getByRole("textbox")).toHaveCount(2);
  });

  test("AC-AUTH-65 正しく入れて「パスワードを変える」を押すと、通知が出て、2 つの欄が空になる", async ({ page }) => {
    const requests = await mockAuth(page, { signedIn: true });
    await page.goto("/account");
    await page.getByRole("checkbox", { name: "パスワードを表示する" }).check();
    await fillAndSubmit(page);
    await expect(page.getByRole("status").filter({ hasText: "パスワードを変えました" })).toBeVisible();
    const field = fields(page);
    await expect(field.current).toHaveValue("");
    await expect(field.next).toHaveValue("");
    await expect(field.current).toHaveAttribute("type", "password");
    expect(requests.map((request) => request.method())).toEqual(["PUT"]);
    expect(requests[0]?.postDataJSON()).toEqual({ currentPassword, newPassword });
  });

  test("AC-AUTH-66 誤った今のパスワードでは、欄の下に文が出て、ログインし直すダイアログが出ない", async ({ page }) => {
    await mockAuth(page, {
      signedIn: true,
      changePassword: apiError(401, "LOGIN_FAILED", "メールアドレスかパスワードが違います。"),
    });
    await page.goto("/account");
    await fillAndSubmit(page, { current: "まちがったあいことば" });
    const field = fields(page);
    await expect(field.current).toHaveAccessibleDescription(/今のパスワードが違います/);
    await expect(field.current).toHaveValue("");
    await expect(field.current).toBeFocused();
    // 新しいパスワードは残す
    await expect(field.next).toHaveValue(newPassword);
    // 応答の message は出さない
    await expect(page.getByText("メールアドレスかパスワードが違います。")).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page).toHaveURL("/account");
  });

  test("LOGIN_LOCKED では、フォームの上に「あと N 分は変えられません」と出て、今のパスワードが空になる", async ({ page }) => {
    await mockAuth(page, {
      signedIn: true,
      changePassword: apiError(429, "LOGIN_LOCKED", "受け付けません。", { retryAfterSeconds: 841 }),
    });
    await page.goto("/account");
    await fillAndSubmit(page);
    await expect(
      page.getByRole("main").getByRole("alert").filter({ hasText: "パスワードの誤りが続いたため、あと 15 分は変えられません" }),
    ).toBeVisible();
    await expect(fields(page).current).toHaveValue("");
    await expect(fields(page).next).toHaveValue(newPassword);
  });

  test("新しいパスワードが 11 文字だと、欄の下に文が出て、要求が送られない", async ({ page }) => {
    const requests = await mockAuth(page, { signedIn: true });
    await page.goto("/account");
    await fillAndSubmit(page, { next: "abcdefghijk" });
    await expect(fields(page).next).toHaveAccessibleDescription(/12 文字以上で入れてください。/);
    expect(requests).toHaveLength(0);
  });

  test("今のパスワードは、11 文字でも送れる", async ({ page }) => {
    const requests = await mockAuth(page, { signedIn: true });
    await page.goto("/account");
    await fillAndSubmit(page, { current: "abcdefghijk" });
    await expect(page.getByRole("status").filter({ hasText: "パスワードを変えました" })).toBeVisible();
    expect(requests).toHaveLength(1);
  });

  test("API が 503 を返すと、通知が出て、2 つの欄の値が残る", async ({ page }) => {
    await mockAuth(page, {
      signedIn: true,
      changePassword: { status: 503, contentType: "text/html", body: "<html>Service Unavailable</html>" },
    });
    await page.goto("/account");
    await fillAndSubmit(page);
    await expect(page.getByRole("alert").filter({ hasText: "今、この機能を使えません" })).toBeVisible();
    await expect(fields(page).current).toHaveValue(currentPassword);
    await expect(fields(page).next).toHaveValue(newPassword);
  });

  test("「パスワードを表示する」は、2 つの欄を一緒に切り替える", async ({ page }) => {
    await mockAuth(page, { signedIn: true });
    await page.goto("/account");
    const field = fields(page);
    const toggle = page.getByRole("checkbox", { name: "パスワードを表示する" });
    await toggle.check();
    await expect(field.current).toHaveAttribute("type", "text");
    await expect(field.next).toHaveAttribute("type", "text");
    await toggle.uncheck();
    await expect(field.current).toHaveAttribute("type", "password");
    await expect(field.next).toHaveAttribute("type", "password");
  });

  test("入力欄の autocomplete は、今のパスワードが current-password、新しいパスワードが new-password", async ({ page }) => {
    await mockAuth(page, { signedIn: true });
    await page.goto("/account");
    await expect(fields(page).current).toHaveAttribute("autocomplete", "current-password");
    await expect(fields(page).next).toHaveAttribute("autocomplete", "new-password");
  });
});
