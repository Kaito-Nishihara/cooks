"use client";

// 送信のボタンがある画面(ログイン、登録など)の入力の状態を持つ共通の処理(決定の記録 0051)。
// 値、エラー、送信中を持ち、検証する時点とエラーの出し方を、画面の共通仕様の 3.8 に合わせる。
import { useRef, useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react";
import type { z } from "zod";

export type ServerFieldError = { path: string; message: string };

/** 1 つの欄にエラーは 1 つだけ出す。誤りが複数あるときは、スキーマが先に見つけたものを使う(3.8) */
export function firstErrorsByField(issues: readonly { path: readonly PropertyKey[]; message: string }[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".");
    if (!(key in errors)) errors[key] = issue.message;
  }
  return errors;
}

function isSubmitButtonOf(target: EventTarget | null, form: HTMLFormElement | null): boolean {
  return target instanceof HTMLButtonElement && target.type === "submit" && form !== null && target.form === form;
}

/** VALIDATION_FAILED の details.fields を読む。形が合わないものは捨てる */
export function readServerFieldErrors(details: Readonly<Record<string, unknown>> | null): ServerFieldError[] {
  const fields = details?.fields;
  if (!Array.isArray(fields)) return [];
  return fields.flatMap((field: unknown) => {
    if (typeof field !== "object" || field === null) return [];
    const { path, message } = field as Record<string, unknown>;
    return typeof path === "string" && typeof message === "string" ? [{ path, message }] : [];
  });
}

export type FieldProps = {
  name: string;
  value: string;
  error: string | undefined;
  ref: (element: HTMLInputElement | null) => void;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onBlur: (event: FocusEvent<HTMLInputElement>) => void;
};

export type Form<K extends string, Output> = {
  values: Readonly<Record<K, string>>;
  isSubmitting: boolean;
  /** 入力欄に渡す値と知らせ。TextField にそのまま広げて渡す */
  field: (name: K) => FieldProps;
  setValue: (name: K, value: string) => void;
  setFieldError: (name: K, message: string) => void;
  focus: (name: K) => void;
  /** バックエンドが返した誤りを欄に割り当て、割り当てられなかった文を返す。フォームの上にまとめて出すためである */
  applyServerErrors: (fields: readonly ServerFieldError[]) => string[];
  /** 送信のときに、すべての欄を検証し、誤りがなければ onValid を呼ぶ。送信中にもう一度押されても、onValid は 1 回だけ呼ぶ */
  handleSubmit: (onValid: (data: Output) => Promise<void>) => (event: FormEvent<HTMLFormElement>) => void;
};

export function useForm<K extends string, Output>({
  schema,
  initialValues,
}: {
  schema: z.ZodType<Output, Record<K, string>>;
  initialValues: Record<K, string>;
}): Form<K, Output> {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Partial<Record<K, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  // 状態の更新を待たずに、2 回目の送信を止めるために使う
  const isSubmittingRef = useRef(false);
  const elements = useRef<Partial<Record<K, HTMLInputElement | null>>>({});
  // 欄の並び。送信で誤りがあったときに、上にある欄からフォーカスを移すために使う
  const order = Object.keys(initialValues) as K[];

  const validate = (target: Record<K, string>): Partial<Record<K, string>> => {
    const result = schema.safeParse(target);
    return result.success ? {} : (firstErrorsByField(result.error.issues) as Partial<Record<K, string>>);
  };
  const setFieldError = (name: K, message: string | undefined): void => {
    setErrors((current) => ({ ...current, [name]: message }));
  };
  const focus = (name: K): void => elements.current[name]?.focus();

  const field = (name: K): FieldProps => ({
    name,
    value: values[name],
    error: errors[name],
    ref: (element) => {
      elements.current[name] = element;
    },
    onChange: (event) => {
      const next = { ...values, [name]: event.target.value };
      setValues(next);
      // 一度エラーを出した欄は、入力のたびに検証し直し、直った時点で消す。まだ出していない欄は、入力の途中で責めない
      if (errors[name] !== undefined) setFieldError(name, validate(next)[name]);
    },
    // 欄を離れたときに、その欄だけを検証する。
    // ただし、同じフォームの送信のボタンへ移るときは検証しない。エラーの文が出てボタンが下にずれると、
    // 押した位置からボタンが外れて送信が届かないためである。送信のときに、すべての欄を検証する
    onBlur: (event) => {
      if (isSubmitButtonOf(event.relatedTarget, event.currentTarget.form)) return;
      setFieldError(name, validate(values)[name]);
    },
  });

  const applyServerErrors = (fields: readonly ServerFieldError[]): string[] => {
    const unmatched: string[] = [];
    const next: Partial<Record<K, string>> = {};
    for (const { path, message } of fields) {
      if ((order as string[]).includes(path)) next[path as K] ??= message;
      else unmatched.push(message);
    }
    setErrors((current) => ({ ...current, ...next }));
    const first = order.find((name) => next[name] !== undefined);
    if (first) focus(first);
    return unmatched;
  };

  const handleSubmit =
    (onValid: (data: Output) => Promise<void>) =>
    (event: FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      if (isSubmittingRef.current) return;
      const result = schema.safeParse(values);
      if (!result.success) {
        const found = firstErrorsByField(result.error.issues) as Partial<Record<K, string>>;
        setErrors(found);
        const first = order.find((name) => found[name] !== undefined);
        if (first) focus(first);
        return;
      }
      setErrors({});
      isSubmittingRef.current = true;
      setIsSubmitting(true);
      void onValid(result.data).finally(() => {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
      });
    };

  return {
    values,
    isSubmitting,
    field,
    setValue: (name, value) => setValues((current) => ({ ...current, [name]: value })),
    setFieldError,
    focus,
    applyServerErrors,
    handleSubmit,
  };
}
