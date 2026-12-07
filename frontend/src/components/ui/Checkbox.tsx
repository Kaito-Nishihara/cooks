import type { ComponentProps, ReactNode } from "react";
import { focusRing } from "@/components/ui/buttonStyles";

export type CheckboxProps = Omit<ComponentProps<"input">, "className" | "type"> & {
  label: string;
};

/** 印を付ける欄。見出しごと押せるようにし、押せる範囲を縦 44px 以上にする(画面の共通仕様の 3.6) */
export function Checkbox({ label, ...rest }: CheckboxProps): ReactNode {
  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2">
      <input {...rest} type="checkbox" className={`size-5 shrink-0 accent-shu ${focusRing}`} />
      {label}
    </label>
  );
}
