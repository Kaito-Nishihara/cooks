import { useId, type ComponentProps, type ReactNode } from "react";
import { focusRing } from "@/components/ui/buttonStyles";

export type TextFieldKind = "text" | "email" | "password" | "number";

export type TextFieldProps = Omit<ComponentProps<"input">, "className" | "type" | "id" | "aria-invalid" | "aria-describedby"> & {
  /** 欄の上にいつも出す見出し。プレースホルダーを見出しの代わりにしない(画面の共通仕様の 3.6) */
  label: string;
  kind?: TextFieldKind;
  /** 見出しの横に「必須」と文字で出す */
  isRequired?: boolean;
  /** 見出しと欄の間に出す補足。例: 「12 文字以上」 */
  help?: string;
  /** 欄の下に出すエラーの文。1 つの欄に 1 つだけ(3.8) */
  error?: string;
};

// 数の欄は type="number" にしない。全角の数字を受け付けて、検証の前に半角へ直すためである(3.8)
const inputTypes: Record<TextFieldKind, { type: string; inputMode?: "decimal" }> = {
  text: { type: "text" },
  email: { type: "email" },
  password: { type: "password" },
  number: { type: "text", inputMode: "decimal" },
};

/**
 * 1 行の入力欄。エラーは、文と絵と枠の太さで示し、aria-describedby で欄と結ぶ(3.8)。
 * 値の検証はしない。検証は src/schema/ のスキーマが受け持つ
 */
export function TextField({ label, kind = "text", isRequired = false, help, error, ...rest }: TextFieldProps): ReactNode {
  const id = useId();
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const describedBy = [help ? helpId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
  const border = error ? "border-2 border-shu-deep" : "border border-line-strong";

  return (
    <div>
      <label htmlFor={id} className="flex flex-wrap items-center gap-2 font-bold">
        {label}
        {isRequired && <span className="rounded-sm border border-shu-deep px-1 text-xs text-shu-deep">必須</span>}
      </label>
      {help && (
        <p id={helpId} className="text-sm text-ink-soft">
          {help}
        </p>
      )}
      <input
        {...rest}
        {...inputTypes[kind]}
        id={id}
        aria-required={isRequired || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`mt-1 block min-h-11 w-full rounded-sm bg-paper px-3 py-2 text-base text-ink read-only:bg-washi ${border} ${focusRing}`}
      />
      {error && (
        <p id={errorId} className="mt-1 flex items-start gap-1 text-sm font-bold text-shu-deep">
          <ErrorMark />
          {error}
        </p>
      )}
    </div>
  );
}

/** エラーの文の先頭に付ける絵。文と一緒に読まれるので、絵そのものは読み上げない */
function ErrorMark(): ReactNode {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-1 size-4 shrink-0 fill-current">
      <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm-.9 3.5h1.8l-.3 5H7.4l-.3-5ZM8 12.6a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Z" />
    </svg>
  );
}
