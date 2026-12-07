import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { buttonClassName, type ButtonVariant } from "@/components/ui/buttonStyles";
import { Spinner } from "@/components/ui/Spinner";

// ref も受け取る。開いた枠を閉じたときに、フォーカスをこのボタンへ戻すためである
export type ButtonProps = Omit<ComponentProps<"button">, "className"> & {
  variant?: ButtonVariant;
  /** 処理中。回る印を出し、押しても何も起きない */
  isBusy?: boolean;
};

/**
 * その場で何かをする操作。画面を移るものは LinkButton にする(3.6)。
 * 文言は、起きることを動詞で書く。例: 「保存する」
 */
export function Button({ variant = "primary", isBusy = false, type = "button", onClick, children, disabled, ...rest }: ButtonProps): ReactNode {
  // 処理中は、disabled にせずフォーカスを残す。押した直後にフォーカスが外れると、キーボードの利用者が位置を見失う
  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    if (isBusy) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled}
      aria-busy={isBusy || undefined}
      onClick={handleClick}
      className={`${buttonClassName(variant)} disabled:cursor-default disabled:opacity-40 aria-busy:cursor-progress`}
    >
      {isBusy && <Spinner size="small" />}
      {children}
    </button>
  );
}
