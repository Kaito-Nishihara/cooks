"use client";

// ログインし直すダイアログ(画面の共通仕様の 4.4、「機能設計: 登録とログイン」の 3.7)。
// 後ろの画面の入力を残したまま、操作の途中で切れたログインをやり直す。
import { useEffect, useState, type ReactNode } from "react";
import { AppLink } from "@/components/layout/AppLink";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { loginRejectionMessage } from "@/domain/apiErrorPolicy";
import { leaveSession } from "@/hooks/leaveSession";
import { readServerFieldErrors, useForm } from "@/hooks/useForm";
import { useReLogin } from "@/hooks/useReLogin";
import { useSessionExpiry } from "@/hooks/useSessionExpiry";
import { reLoginFormSchema } from "@/schema/authSchema";

const UNAVAILABLE_CODES: ReadonlySet<string> = new Set(["DEPENDENCY_UNAVAILABLE", "NETWORK_ERROR", "TIMEOUT"]);

export function ReLoginDialog(): ReactNode {
  const { expiredUser, isDialogOpen } = useSessionExpiry();
  // 閉じたら中身ごと外す。次に開いたときに、前のパスワードやエラーを残さないためである
  if (!expiredUser || !isDialogOpen) return null;
  return <OpenReLoginDialog email={expiredUser.email ?? ""} />;
}

function OpenReLoginDialog({ email }: { email: string }): ReactNode {
  const { dismiss } = useSessionExpiry();
  const reLogin = useReLogin();
  const form = useForm({ schema: reLoginFormSchema, initialValues: { password: "" } });
  const [formError, setFormError] = useState<string | null>(null);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmingLeave, setIsConfirmingLeave] = useState(false);

  // 最初の欄(メールアドレス)は読み取り専用なので、入力できるパスワードの欄へフォーカスを移す。
  // 子の Dialog が開いた後に走るので、Dialog が移したフォーカスを上書きできる
  useEffect(() => {
    form.focus("password");
    // 開いたときの 1 回だけにする。入力のたびに移すと、ほかの操作ができない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 送信中は閉じさせない。閉じた後にログインが済むと、失敗として扱った操作を送り直すことになるためである
  const close = (): void => {
    if (!form.isSubmitting) dismiss();
  };

  const onSubmit = form.handleSubmit(async ({ password }) => {
    const failure = await reLogin(password);
    if (!failure) return;
    const rejection = loginRejectionMessage(failure.code, failure.details);
    if (rejection) {
      setFormError(rejection);
      form.setValue("password", "");
      setIsPasswordVisible(false);
      form.focus("password");
      return;
    }
    if (failure.code === "VALIDATION_FAILED") {
      const unmatched = form.applyServerErrors(readServerFieldErrors(failure.details));
      if (unmatched.length > 0) setFormError(unmatched.join(" "));
      return;
    }
    setFormError(
      UNAVAILABLE_CODES.has(failure.code)
        ? "今、この機能を使えません。しばらくしてから、もう一度お試しください。"
        : failure.message,
    );
  });

  return (
    <>
      <Dialog isOpen title="もう一度ログインしてください" onClose={close}>
        <form
          noValidate
          onSubmit={(event) => {
            setFormError(null);
            onSubmit(event);
          }}
          className="flex flex-col gap-4"
        >
          <p>ログインの期限が切れました。続けるには、もう一度ログインしてください</p>
          {formError && <Notice tone="error">{formError}</Notice>}
          {/* 書き換えられなくする。前の人の入力を、別の人のレシピ帳へ保存しないためである */}
          <TextField label="メールアドレス" kind="email" value={email} readOnly autoComplete="email" />
          <TextField
            {...form.field("password")}
            // 欄を離れたときの検証をしない。「閉じる」を押したときにエラーの文が出てボタンがずれ、押せなくなるためである
            onBlur={undefined}
            label="パスワード"
            kind={isPasswordVisible ? "text" : "password"}
            isRequired
            autoComplete="current-password"
          />
          <Checkbox
            label="パスワードを表示する"
            checked={isPasswordVisible}
            onChange={(event) => setIsPasswordVisible(event.target.checked)}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" isBusy={form.isSubmitting}>
              ログインする
            </Button>
            <Button variant="subtle" onClick={close}>
              閉じる
            </Button>
          </div>
          <p>
            <AppLink
              href="/login"
              className="font-bold text-shu-deep underline"
              onClick={(event) => {
                // すぐには移らず、入力が失われることを先に確かめる
                event.preventDefault();
                if (!form.isSubmitting) setIsConfirmingLeave(true);
              }}
            >
              別のアカウントでログインする
            </AppLink>
          </p>
        </form>
      </Dialog>
      <Dialog
        isOpen={isConfirmingLeave}
        title="別のアカウントでログインしますか"
        onClose={() => setIsConfirmingLeave(false)}
        actions={
          <>
            <Button variant="subtle" onClick={() => setIsConfirmingLeave(false)}>
              やめる
            </Button>
            <Button onClick={() => leaveSession("/login")}>ログインの画面へ移る</Button>
          </>
        }
      >
        <p>入力中の内容は失われます。この操作は取り消せません。</p>
      </Dialog>
    </>
  );
}
