// 登録の画面(「機能設計: 登録とログイン」の 3.2、3.4、画面の共通仕様の 3.8、3.9)。
// API の応答は差し替える。本物の auth-service につないだ確かめは、kind の上で行う(#49)。
import { expect, test, type Page } from "@playwright/test";
import { apiError, mockAuth } from "./support/auth";

const password = "ながいあいことばをつかう2026";

function fields(page: Page) {
  return {
    displayName: page.getByRole("textbox", { name: /表示名/ }),
    email: page.getByRole("textbox", { name: /メールアドレス/ }),
    // 「パスワードを表示する」のチェックボックスに当たらないよう、名前を完全に一致させる
    password: page.getByRole("textbox", { name: "パスワード 必須", exact: true }),
  };
}

async function fillAndSubmit(page: Page, values: { displayName?: string; email?: string; password?: string }): Promise<void> {
  const field = fields(page);
  await field.displayName.fill(values.displayName ?? "みさき");
  await field.email.fill(values.email ?? "misaki@example.com");
  await field.password.fill(values.password ?? password);
  await page.getByRole("button", { name: "登録する" }).click();
}

test.describe("登録の結果", () => {
  test("AC-AUTH-52 正しい入力で「登録する」を押すと、/ へ移り、ヘッダーに「みさき」が出る", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/register");
    await fillAndSubmit(page, {});
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("banner").getByText("みさき").filter({ visible: true })).toBeVisible();
  });

  test("表示名とメールアドレスは前後の空白を取って送り、パスワードは入れたまま送る", async ({ page }) => {
    const requests = await mockAuth(page, {});
    await page.goto("/register");
    await fillAndSubmit(page, { displayName: "\u3000みさき ", email: " misaki@example.com ", password: ` ${password} ` });
    await expect(page).toHaveURL("/");
    expect(requests).toHaveLength(1);
    const [sent] = requests;
    expect(sent?.url()).toMatch(/\/api\/auth\/register$/);
    expect(sent?.postDataJSON()).toEqual({ displayName: "みさき", email: "misaki@example.com", password: ` ${password} ` });
  });

  test("next があれば、登録した後にその画面へ移り、フラグメントを引き継ぐ", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/register?next=%2Fmenu#T");
    await fillAndSubmit(page, {});
    await expect(page).toHaveURL("/menu#T");
  });

  test("AC-AUTH-54 登録済みのメールアドレスでは、欄の下に文が出て、表示名とメールアドレスが残り、パスワードが空になる", async ({ page }) => {
    await mockAuth(page, { register: apiError(409, "EMAIL_TAKEN", "このメールアドレスは、すでに登録されています。") });
    await page.goto("/register");
    await page.getByRole("checkbox", { name: "パスワードを表示する" }).check();
    await fillAndSubmit(page, {});
    const field = fields(page);
    await expect(field.email).toHaveAccessibleDescription(/このメールアドレスは、すでに登録されています。/);
    await expect(field.email).toHaveAttribute("aria-invalid", "true");
    await expect(field.email).toBeFocused();
    await expect(field.displayName).toHaveValue("みさき");
    await expect(field.email).toHaveValue("misaki@example.com");
    await expect(field.password).toHaveValue("");
    // パスワードを空にしたときは、表示を外す(3.1)
    await expect(field.password).toHaveAttribute("type", "password");
    await expect(page).toHaveURL("/register");
  });

  test("AC-UI-49 API が VALIDATION_FAILED と email の誤りを返すと、メールアドレスの欄の下にその文が出る", async ({ page }) => {
    await mockAuth(page, {
      register: apiError(400, "VALIDATION_FAILED", "入力に誤りがあります。", {
        fields: [{ path: "email", code: "INVALID_FORMAT", message: "形が正しくありません。" }],
      }),
    });
    await page.goto("/register");
    await fillAndSubmit(page, {});
    await expect(fields(page).email).toHaveAccessibleDescription(/形が正しくありません。/);
  });

  test("欄に結べない VALIDATION_FAILED の誤りは、フォームの上に出す", async ({ page }) => {
    await mockAuth(page, {
      register: apiError(400, "VALIDATION_FAILED", "入力に誤りがあります。", {
        fields: [{ path: "nickname", code: "INVALID_FORMAT", message: "知らない項目です。" }],
      }),
    });
    await page.goto("/register");
    await fillAndSubmit(page, {});
    await expect(page.getByRole("main").getByRole("alert").filter({ hasText: "知らない項目です。" })).toBeVisible();
  });

  test("登録の API が 503 を返すと、通知が出て、表示名とメールアドレスが残り、パスワードが空になる", async ({ page }) => {
    await mockAuth(page, { register: { status: 503, contentType: "text/html", body: "<html>Service Unavailable</html>" } });
    await page.goto("/register");
    await fillAndSubmit(page, {});
    await expect(page.getByRole("alert").filter({ hasText: "今、この機能を使えません" })).toBeVisible();
    const field = fields(page);
    await expect(field.displayName).toHaveValue("みさき");
    await expect(field.email).toHaveValue("misaki@example.com");
    await expect(field.password).toHaveValue("");
    await expect(page).toHaveURL("/register");
  });

  test("AC-AUTH-62 ログインした状態で /register を開くと、/ へ移る", async ({ page }) => {
    await mockAuth(page, { signedIn: true });
    await page.goto("/register");
    await expect(page).toHaveURL("/");
  });
});

test.describe("入力の検証", () => {
  test("AC-AUTH-53 パスワードを 11 文字にすると、欄の下に文が出て、要求が送られない", async ({ page }) => {
    const requests = await mockAuth(page, {});
    await page.goto("/register");
    await fillAndSubmit(page, { password: "abcdefghijk" });
    const field = fields(page);
    await expect(field.password).toHaveAccessibleDescription(/12 文字以上で入れてください。/);
    await expect(field.password).toBeFocused();
    expect(requests).toHaveLength(0);
  });

  test("AC-AUTH-55 全角のメールアドレスを入れて欄を離れると、欄の下に形の誤りが出る", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/register");
    const field = fields(page);
    await field.email.fill("ｍｉｓａｋｉ＠ｅｘａｍｐｌｅ．ｃｏｍ");
    await field.password.focus();
    await expect(field.email).toHaveAccessibleDescription(
      /メールアドレスの形が正しくありません。半角の英数字と記号で入れてください。/,
    );
  });

  test("3 つの欄が空のまま送信すると、表示名の欄にフォーカスが移り、3 つともエラーになる", async ({ page }) => {
    const requests = await mockAuth(page, {});
    await page.goto("/register");
    await page.getByRole("button", { name: "登録する" }).click();
    const field = fields(page);
    await expect(field.displayName).toBeFocused();
    await expect(field.displayName).toHaveAccessibleDescription(/表示名を入れてください。/);
    await expect(field.email).toHaveAttribute("aria-invalid", "true");
    await expect(field.password).toHaveAttribute("aria-invalid", "true");
    expect(requests).toHaveLength(0);
  });

  test("表示名が 51 文字だと、欄の下に文が出る", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/register");
    await fillAndSubmit(page, { displayName: "あ".repeat(51) });
    await expect(fields(page).displayName).toHaveAccessibleDescription(/50 文字までで入れてください。/);
  });
});

test.describe("画面の部品", () => {
  test("AC-AUTH-56 パスワードを再設定できないことと、確認のメールを送らないことを伝える文が出ている", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/register");
    const field = fields(page);
    await expect(field.password).toHaveAccessibleDescription(/忘れたときの再設定は、まだできません/);
    await expect(field.email).toHaveAccessibleDescription(/確認のメールは送りません/);
  });

  test("入力欄の autocomplete は、表示名が nickname、パスワードが new-password", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/register");
    const field = fields(page);
    await expect(field.displayName).toHaveAttribute("autocomplete", "nickname");
    await expect(field.email).toHaveAttribute("autocomplete", "email");
    await expect(field.password).toHaveAttribute("autocomplete", "new-password");
  });

  test("AC-AUTH-60 「パスワードを表示する」を付けると type が text になり、外すと password に戻る", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/register");
    const passwordField = fields(page).password;
    const toggle = page.getByRole("checkbox", { name: "パスワードを表示する" });
    await expect(passwordField).toHaveAttribute("type", "password");
    await toggle.check();
    await expect(passwordField).toHaveAttribute("type", "text");
    await toggle.uncheck();
    await expect(passwordField).toHaveAttribute("type", "password");
  });

  test("「ログインする」のリンクは next とフラグメントを引き継ぎ、招待から来たときは知らせが出る", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/register?next=%2Finvite#T");
    await expect(page.getByRole("link", { name: "ログインする" })).toHaveAttribute("href", "/login?next=%2Finvite#T");
    await expect(page.getByRole("status").filter({ hasText: "招待を受けるには" })).toBeVisible();
  });

  test("招待から来たのでなければ、招待の知らせを出さない", async ({ page }) => {
    await mockAuth(page, {});
    await page.goto("/register?next=%2Fmenu");
    await expect(page.getByRole("heading", { name: "登録", level: 1 })).toBeVisible();
    await expect(page.getByText("招待を受けるには")).toHaveCount(0);
  });
});
