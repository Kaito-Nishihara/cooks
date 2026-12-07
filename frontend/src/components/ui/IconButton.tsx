import type { ButtonHTMLAttributes, ReactNode } from "react";
import { focusRing } from "@/components/ui/buttonStyles";

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "aria-label" | "aria-pressed"> & {
  /** 絵だけでは役目が伝わらないので、名前を必ず受け取る。例: 「人数を増やす」 */
  label: string;
  /** 切り替えのボタンのときだけ渡す。押してあると地を ink にする */
  isPressed?: boolean;
  children: ReactNode;
};

/** 絵だけの丸いボタン。押してある状態は、地を ink にし、輪郭を tamago にする(3.6) */
export function IconButton({ label, isPressed, type = "button", children, ...rest }: IconButtonProps): ReactNode {
  return (
    <button
      {...rest}
      type={type}
      aria-label={label}
      aria-pressed={isPressed}
      className={`inline-flex size-11 items-center justify-center rounded-full border-2 border-line-strong bg-paper text-ink transition-colors hover:bg-washi-deep disabled:cursor-default disabled:opacity-40 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white ${focusRing} aria-pressed:focus-visible:outline-tamago`}
    >
      {children}
    </button>
  );
}
