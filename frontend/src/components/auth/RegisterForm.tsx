"use client";

// 登録の画面の中身(「機能設計: 登録とログイン」の 3.2、3.4)。
import { useState, type ReactNode } from "react";
import { AppLink } from "@/components/layout/AppLink";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { showsRequestId } from "@/domain/apiErrorPolicy";
import { isInvitationNext, switchAuthPageHref } from "@/domain/nextPath";
import { readServerFieldErrors, useForm } from "@/hooks/useForm";
import { useLeaveWhenSignedIn } from "@/hooks/useLeaveWhenSignedIn";
import { useLocationHash } from "@/hooks/useLocationHash";
import { useLocationSearch } from "@/hooks/useLocationSearch";
import { useRegister } from "@/hooks/useRegister";
import { useToast } from "@/hooks/useToast";
import { registerFormSchema } from "@/schema/authSchema";

export function RegisterForm(): ReactNode {
  const search = useLocationSearch();
  const hash = useLocationHash();
  useLeaveWhenSignedIn(search, hash);
  const register = useRegister();
  const toast = useToast();
  const form = useForm({
    schema: registerFormSchema,
    initialValues: { displayName: "", email: "", password: "" },
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  // 失敗したときは、表示名とメールアドレスを残し、パスワードだけを空にする
  const clearPassword = (): void => {
    form.setValue("password", "");
    setIsPasswordVisible(false);
  };

  const onSubmit = form.handleSubmit(async (data) => {
    const failure = await register(data);
    if (!failure) {
      setIsPasswordVisible(false);
      return;
    }
    switch (failure.code) {
      case "EMAIL_TAKEN":
        form.setFieldError("email", "このメールアドレスは、すでに登録されています。");
        clearPassword();
        form.focus("email");
        return;
      case "VALIDATION_FAILED": {
        const unmatched = form.applyServerErrors(readServerFieldErrors(failure.details));
        if (unmatched.length > 0) setFormError(unmatched.join(" "));
        return;
      }
      default:
        toast.showError(failure.message, showsRequestId(failure.code) ? failure.requestId : null);
        clearPassword();
    }
  });

  return (
    <div className="mx-auto flex w-full max-w-narrow flex-col gap-6">
      <h1 className="font-serif text-3xl font-bold">登録</h1>
      {isInvitationNext(search) && <Notice tone="info">招待を受けるには、ログインか登録が必要です</Notice>}
      {formError && <Notice tone="error">{formError}</Notice>}
      <form
        noValidate
        onSubmit={(event) => {
          // フォームの上のエラーは、次に送信を押したときに消す。入力を始めただけでは消さない
          setFormError(null);
          onSubmit(event);
        }}
        className="flex flex-col gap-4"
      >
        <TextField
          {...form.field("displayName")}
          label="表示名"
          isRequired
          help="50 文字まで。レシピ帳のメンバーに表示されます"
          autoComplete="nickname"
        />
        <TextField
          {...form.field("email")}
          label="メールアドレス"
          kind="email"
          isRequired
          help="確認のメールは送りません。打ち間違いがないか確かめてください"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
        />
        <TextField
          {...form.field("password")}
          label="パスワード"
          kind={isPasswordVisible ? "text" : "password"}
          isRequired
          help="12 文字以上。忘れたときの再設定は、まだできません。忘れないように控えてください"
          autoComplete="new-password"
        />
        <Checkbox
          label="パスワードを表示する"
          checked={isPasswordVisible}
          onChange={(event) => setIsPasswordVisible(event.target.checked)}
        />
        <div>
          <Button type="submit" isBusy={form.isSubmitting}>
            登録する
          </Button>
        </div>
      </form>
      <p>
        登録済みの方は{" "}
        <AppLink href={switchAuthPageHref("/login", search, hash)} className="font-bold text-shu-deep underline">
          ログインする
        </AppLink>
      </p>
    </div>
  );
}
