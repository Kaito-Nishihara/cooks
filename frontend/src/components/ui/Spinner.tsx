import type { ReactNode } from "react";

export type SpinnerProps = {
  size?: "small" | "large";
  /** 読み上げる言葉。例: 「読み込み中」 */
  label?: string;
};

const sizes = { small: "size-4", large: "size-8" };

/** 回る印。動きを減らす設定のときは、globals.css が回転を止める */
export function Spinner({ size = "small", label = "処理中" }: SpinnerProps): ReactNode {
  return (
    <span role="status" aria-label={label} className="inline-flex">
      <span className={`${sizes[size]} animate-spin rounded-full border-2 border-current border-t-transparent`} />
    </span>
  );
}
