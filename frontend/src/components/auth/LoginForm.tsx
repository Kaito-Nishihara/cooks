"use client";

// ログインの画面の中身(「機能設計: 登録とログイン」の 3.3、3.4)。
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AppLink } from "@/components/layout/AppLink";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { lockedMinutes, showsRequestId } from "@/domain/apiErrorPolicy";
import { isInvitationNext, nextDestination, switchAuthPageHref } from "@/domain/nextPath";
import { readServerFieldErrors, useForm } from "@/hooks/useForm";
import { useLocationHash } from "@/hooks/useLocationHash";
import { useLocationSearch } from "@/hooks/useLocationSearch";
import { useLogin } from "@/hooks/useLogin";
import { useSession } from "@/hooks/useSession";
import { useToast } from "@/hooks/useToast";
import { loginFormSchema } from "@/schema/authSchema";

export function LoginForm(): ReactNode {
  const router = useRouter();
  const search = useLocationSearch();
  const hash = useLocationHash();
  const session = useSession();
  const login = useLogin();
  const toast = useToast();
  const form = useForm({ schema: loginFormSchema, initialValues: { email: "", password: "" } });
  const [formError, setFormError] = useState<string | null>(null);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  // ログインしている人が開いたときと、ログインに成功したときに、next の画面へ移る。
  // 履歴は置き換える。「戻る」でログインの画面に戻らないようにするためである
  const isSignedIn = session.status === "signedIn";
  useEffect(() => {
    if (isSignedIn) router.replace(nextDestination(search, hash));
  }, [isSignedIn, router, search, hash]);

  const clearPassword = (): void => {
    form.setValue("password", "");
    setIsPasswordVisible(false);
  };

  const onSubmit = form.handleSubmit(async (data) => {
    const failure = await login(data);
    if (!failure) {
      setIsPasswordVisible(false);
      return;
    }
    switch (failure.code) {
      case "LOGIN_FAILED":
        // どちらの欄が違うかを示さない。登録されているかを、外から調べられないようにするためである
        setFormError("メールアドレスかパスワードが違います。");
        clearPassword();
        form.focus("password");
        return;
      case "LOGIN_LOCKED":
        setFormError(`ログインの失敗が続いたため、あと ${lockedMinutes(failure.details?.retryAfterSeconds)} 分は受け付けません`);
        clearPassword();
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
      <h1 className="font-serif text-3xl font-bold">ログイン</h1>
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
          {...form.field("email")}
          label="メールアドレス"
          kind="email"
          isRequired
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
        />
        <TextField
          {...form.field("password")}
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
        <div>
          <Button type="submit" isBusy={form.isSubmitting}>
            ログインする
          </Button>
        </div>
      </form>
      <p>
        はじめての方は{" "}
        <AppLink href={switchAuthPageHref("/register", search, hash)} className="font-bold text-shu-deep underline">
          登録する
        </AppLink>
      </p>
    </div>
  );
}
