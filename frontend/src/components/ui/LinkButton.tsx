import type { AnchorHTMLAttributes, ReactNode } from "react";
import { buttonClassName, type ButtonVariant } from "@/components/ui/buttonStyles";

export type LinkButtonProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className"> & {
  href: string;
  variant?: ButtonVariant;
};

/**
 * ボタンの見た目のリンク。画面を移るものは、読み上げで役目が伝わるように <a> にする(3.6)。
 * 業務を知らない部品なので、移る前の確かめ(AppLink)は持たない。アプリの中のリンクは、AppLink から使う
 */
export function LinkButton({ variant = "primary", children, ...rest }: LinkButtonProps): ReactNode {
  return (
    <a {...rest} className={buttonClassName(variant)}>
      {children}
    </a>
  );
}
