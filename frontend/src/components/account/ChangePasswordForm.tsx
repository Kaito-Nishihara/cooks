"use client";

// パスワードを変えるフォーム(「機能設計: 登録とログイン」の 3.5)。
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { lockedMinutes, showsRequestId } from "@/domain/apiErrorPolicy";
import { useChangePassword } from "@/hooks/useChangePassword";
import { readServerFieldErrors, useForm } from "@/hooks/useForm";
import { useToast } from "@/hooks/useToast";
import { changePasswordFormSchema } from "@/schema/authSchema";

export function ChangePasswordForm(): ReactNode {
  const changePassword = useChangePassword();
  const toast = useToast();
  const form = useForm({
    schema: changePasswordFormSchema,
    initialValues: { currentPassword: "", newPassword: "" },
  });
  const [formError, setFormError] = useState<string | null>(null);
  // 2 つの欄を一緒に切り替える
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const clearCurrentPassword = (): void => {
    form.setValue("currentPassword", "");
    setIsPasswordVisible(false);
  };

  const onSubmit = form.handleSubmit(async (data) => {
    const failure = await changePassword(data);
    if (!failure) {
      toast.showSuccess("パスワードを変えました。ほかの端末はログアウトされました");
      form.setValue("currentPassword", "");
      form.setValue("newPassword", "");
      setIsPasswordVisible(false);
      return;
    }
    switch (failure.code) {
      case "LOGIN_FAILED":
        // 誤っている欄が今のパスワードに決まるので、応答の message(メールアドレスかパスワード)は使わず、この画面の文で出す
        form.setFieldError("currentPassword", "今のパスワードが違います");
        clearCurrentPassword();
        form.focus("currentPassword");
        return;
      case "LOGIN_LOCKED":
        setFormError(`パスワードの誤りが続いたため、あと ${lockedMinutes(failure.details?.retryAfterSeconds)} 分は変えられません`);
        clearCurrentPassword();
        return;
      case "VALIDATION_FAILED": {
        const unmatched = form.applyServerErrors(readServerFieldErrors(failure.details));
        if (unmatched.length > 0) setFormError(unmatched.join(" "));
        return;
      }
      default:
        // 401 と UNAUTHENTICATED は、ログインし直すダイアログを足すときに、ここから分ける(#48 の 6 番目)。
        // それまでは、ほかの失敗と同じく通知を出し、2 つの欄の値を残す
        toast.showError(failure.message, showsRequestId(failure.code) ? failure.requestId : null);
    }
  });

  return (
    <section aria-labelledby="change-password-heading" className="flex flex-col gap-4">
      <h2 id="change-password-heading" className="font-serif text-2xl font-bold">
        パスワードを変える
      </h2>
      <p>パスワードを変えると、ほかの端末はログアウトされます。この端末は、ログインしたままです</p>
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
          {...form.field("currentPassword")}
          label="今のパスワード"
          kind={isPasswordVisible ? "text" : "password"}
          isRequired
          autoComplete="current-password"
        />
        <TextField
          {...form.field("newPassword")}
          label="新しいパスワード"
          kind={isPasswordVisible ? "text" : "password"}
          isRequired
          help="12 文字以上"
          autoComplete="new-password"
        />
        <Checkbox
          label="パスワードを表示する"
          checked={isPasswordVisible}
          onChange={(event) => setIsPasswordVisible(event.target.checked)}
        />
        <div>
          <Button type="submit" isBusy={form.isSubmitting}>
            パスワードを変える
          </Button>
        </div>
      </form>
    </section>
  );
}
