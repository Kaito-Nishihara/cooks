// ログインし直すダイアログ(画面の共通仕様の 3.9 と 4.4、「機能設計: 登録とログイン」の 3.7)。
// 操作の途中でログインが切れる画面は、今はパスワードの変更だけなので、AC-UI-28、30、59〜61 もアカウントの画面で確かめる。
// 保存の画面で「保存しました」と出ること(AC-UI-29)は、レシピの編集を作るときに確かめる。
import { expect, test, type Page, type Request } from "@playwright/test";
import { apiError, expired, mockAuth, okChangePassword, okRegister, type AuthResponse } from "./support/auth";
import { testUser } from "./support/session";

const currentPassword = "いまのあいことばをつかう2026";
const newPassword = "あたらしいあいことばをつかう2026";

function dialogOf(page: Page) {
  const dialog = page.getByRole("dialog", { name: "もう一度ログインしてください" });
  return {
    dialog,
    email: dialog.getByRole("textbox", { name: "メールアドレス", exact: true }),
    password: dialog.getByRole("textbox", { name: "パスワード 必須", exact: true }),
    submit: dialog.getByRole("button", { name: "ログインする" }),
    close: dialog.getByRole("button", { name: "閉じる" }),
  };
}

function pathsOf(requests: Request[]): string[] {
  return requests.map((request) => `${request.method()} ${new URL(request.url()).pathname}`);
}

/** パスワードの変更を送り、ログインが切れていてダイアログが出たところまで進める */
async function expireWhileChanging(
  page: Page,
  { login, changePassword = [expired, okChangePassword] }: { login?: AuthResponse | AuthResponse[]; changePassword?: AuthResponse[] } = {},
): Promise<Request[]> {
  const requests = await mockAuth(page, { signedIn: true, login, changePassword });
  await page.goto("/account");
  await submitChange(page);
  await expect(dialogOf(page).dialog).toBeVisible();
  return requests;
}

async function submitChange(page: Page): Promise<void> {
  await page.getByLabel("今のパスワード").fill(currentPassword);
  await page.getByLabel("新しいパスワード").fill(newPassword);
  await page.getByRole("button", { name: "パスワードを変える" }).click();
}

async function expectInputsKept(page: Page): Promise<void> {
  await expect(page.getByLabel("今のパスワード")).toHaveValue(currentPassword);
  await expect(page.getByLabel("新しいパスワード")).toHaveValue(newPassword);
}

/** タブに戻ってきたときの取り直しを起こし、401 が返るまで待つ */
async function returnToTab(page: Page): Promise<void> {
  const answered = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/me");
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
  expect((await answered).status()).toBe(401);
}

test("AC-UI-28 AC-UI-59 操作が 401 を返すと、画面を移らずにダイアログが出て、入力と表示名が残る", async ({ page }) => {
  await expireWhileChanging(page);
  await expect(page).toHaveURL("/account");
  await expectInputsKept(page);
  await expect(page.locator("header").getByText("みさき").filter({ visible: true })).toBeVisible();
  await expect(dialogOf(page).password).toBeFocused();
});

test("AC-UI-30 メールアドレスの欄には切れる前の値が出て、書き換えられない", async ({ page }) => {
  await expireWhileChanging(page);
  const { email } = dialogOf(page);
  await expect(email).toHaveValue(testUser.email);
  await email.click();
  await page.keyboard.type("x");
  await expect(email).toHaveValue(testUser.email);
});

test("AC-AUTH-67 正しいパスワードを入れると、同じ本文のパスワードの変更がもう一度送られる", async ({ page }) => {
  const requests = await expireWhileChanging(page);
  const { dialog, password, submit } = dialogOf(page);
  await password.fill(currentPassword);
  await submit.click();
  await expect(page.getByRole("status").filter({ hasText: "パスワードを変えました" })).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL("/account");
  expect(pathsOf(requests)).toEqual(["PUT /api/me/password", "POST /api/auth/login", "PUT /api/me/password"]);
  const [first, login, second] = requests;
  expect(login?.postDataJSON()).toEqual({ email: testUser.email, password: currentPassword });
  expect(second?.postDataJSON()).toEqual(first?.postDataJSON());
});

test("ダイアログが出ている間にタブへ戻っても画面を移らず、ログインし直すと送り直される", async ({ page }) => {
  const requests = await expireWhileChanging(page);
  await returnToTab(page);
  // 移るとすれば応答のすぐ後なので、少し待ってから確かめる。ログインし直した後の URL だけでは、
  // 一度ログインの画面へ移って戻ってきた(入力は消えている)場合と見分けられない
  await page.waitForTimeout(300);
  await expect(page).toHaveURL("/account");
  await expectInputsKept(page);
  const { dialog, password, submit } = dialogOf(page);
  await expect(dialog).toBeVisible();
  await password.fill(currentPassword);
  await submit.click();
  await expect(page.getByRole("status").filter({ hasText: "パスワードを変えました" })).toBeVisible();
  await expect(page).toHaveURL("/account");
  expect(requests).toHaveLength(3);
});

test("AC-AUTH-72 誤ったパスワードでは、ダイアログが開いたまま中に文が出て、後ろの入力が残る", async ({ page }) => {
  const requests = await expireWhileChanging(page, {
    login: apiError(401, "LOGIN_FAILED", "メールアドレスかパスワードが違います。"),
  });
  const { dialog, password, submit } = dialogOf(page);
  await password.fill("まちがったあいことば");
  await submit.click();
  await expect(dialog.getByRole("alert")).toContainText("メールアドレスかパスワードが違います。");
  await expect(password).toHaveValue("");
  await expect(password).toBeFocused();
  await expectInputsKept(page);
  expect(pathsOf(requests)).toEqual(["PUT /api/me/password", "POST /api/auth/login"]);
});

test("LOGIN_LOCKED では、ダイアログの中に待つ分が出て、パスワードが空になる", async ({ page }) => {
  await expireWhileChanging(page, { login: apiError(429, "LOGIN_LOCKED", "受け付けません。", { retryAfterSeconds: 841 }) });
  const { dialog, password, submit } = dialogOf(page);
  await password.fill(currentPassword);
  await submit.click();
  await expect(dialog.getByRole("alert")).toContainText("あと 15 分は受け付けません");
  await expect(password).toHaveValue("");
});

test("ログインが 503 のときは、ダイアログの中に文が出て、後ろの入力が残る", async ({ page }) => {
  await expireWhileChanging(page, { login: { status: 503, contentType: "text/html", body: "<html>Service Unavailable</html>" } });
  const { dialog, password, submit } = dialogOf(page);
  await password.fill(currentPassword);
  await submit.click();
  await expect(dialog.getByRole("alert")).toContainText("今、この機能を使えません。しばらくしてから、もう一度お試しください。");
  await expectInputsKept(page);
});

test("空のまま「ログインする」を押すと、欄の下に文が出て、要求が送られない", async ({ page }) => {
  const requests = await expireWhileChanging(page);
  const { password, submit } = dialogOf(page);
  await submit.click();
  await expect(password).toHaveAccessibleDescription(/パスワードを入れてください。/);
  expect(requests).toHaveLength(1);
});

test("AC-UI-60 ダイアログを閉じた後にタブへ戻っても、画面を移らず、入力が残り、もう一度操作するとまた出る", async ({ page }) => {
  await expireWhileChanging(page, { changePassword: [expired] });
  const { dialog, close } = dialogOf(page);
  await close.click();
  await expect(dialog).toHaveCount(0);
  await returnToTab(page);
  // 移るとすれば応答のすぐ後なので、少し待ってから確かめる
  await page.waitForTimeout(300);
  await expect(page).toHaveURL("/account");
  await expectInputsKept(page);
  // 利用者が自分で閉じたので、失敗の通知は出さない
  await expect(page.getByText("ログインが必要です。")).toHaveCount(0);

  await page.getByRole("button", { name: "パスワードを変える" }).click();
  await expect(dialog).toBeVisible();
});

test("AC-UI-61 「別のアカウントでログインする」は、確かめてから /login へ移る", async ({ page }) => {
  await expireWhileChanging(page);
  await page.evaluate(() => localStorage.setItem("rb.currentBookId", "b1"));
  const link = dialogOf(page).dialog.getByRole("link", { name: "別のアカウントでログインする" });
  const confirm = page.getByRole("dialog", { name: "別のアカウントでログインしますか" });

  await link.click();
  await expect(confirm.getByRole("button", { name: "やめる" })).toBeFocused();
  await confirm.getByRole("button", { name: "やめる" }).click();
  await expect(confirm).toBeHidden();
  await expect(dialogOf(page).dialog).toBeVisible();
  await expectInputsKept(page);

  await link.click();
  await confirm.getByRole("button", { name: "ログインの画面へ移る" }).click();
  await expect(page).toHaveURL("/login");
  const header = page.locator("header");
  await expect(header.getByRole("link", { name: "ログイン" }).filter({ visible: true })).toBeVisible();
  await expect(header.getByRole("link", { name: "登録" }).filter({ visible: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("rb.currentBookId"))).toBeNull();
});

test("ログインし直した人の識別子が違うときは、要求を送り直さず / へ移る", async ({ page }) => {
  const requests = await expireWhileChanging(page, { login: { status: 200, body: { ...testUser, id: "u2" } } });
  const { password, submit } = dialogOf(page);
  await password.fill(currentPassword);
  await submit.click();
  await expect(page).toHaveURL("/");
  expect(pathsOf(requests)).toEqual(["PUT /api/me/password", "POST /api/auth/login"]);
});

test("AC-AUTH-73 登録、ログイン、パスワードの変更の後、保存領域にメールアドレスとパスワードが残らない", async ({ page }) => {
  const stored = (): Promise<string> =>
    page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]));
  const expectNotStored = async (): Promise<void> => {
    const values = await stored();
    for (const secret of [testUser.email, currentPassword, newPassword]) expect(values).not.toContain(secret);
  };
  await mockAuth(page, { register: okRegister });

  await page.goto("/register");
  await page.getByRole("textbox", { name: "表示名 必須" }).fill("みさき");
  await page.getByRole("textbox", { name: "メールアドレス 必須" }).fill(testUser.email);
  await page.getByRole("textbox", { name: "パスワード 必須", exact: true }).fill(currentPassword);
  await page.getByRole("button", { name: "登録する" }).click();
  await expect(page).toHaveURL("/");
  await expectNotStored();

  await page.goto("/account");
  await submitChange(page);
  await expect(page.getByRole("status").filter({ hasText: "パスワードを変えました" })).toBeVisible();
  await expectNotStored();

  await page.locator("header").getByRole("button", { name: /みさき/ }).click();
  await page.locator("header").getByRole("button", { name: "ログアウト" }).filter({ visible: true }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/login");
  await page.getByRole("textbox", { name: "メールアドレス 必須" }).fill(testUser.email);
  await page.getByRole("textbox", { name: "パスワード 必須", exact: true }).fill(newPassword);
  await page.getByRole("button", { name: "ログインする" }).click();
  await expect(page).toHaveURL("/");
  await expectNotStored();
});
