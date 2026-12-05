import type { ReactNode } from "react";

export type SkeletonProps = {
  /** 行は文の 1 行の高さ、四角は写真やカードの置き場 */
  shape?: "line" | "box";
};

const shapes = { line: "h-4 w-full rounded-sm", box: "aspect-4/3 w-full rounded-card" };

/**
 * 読み込み中に、中身と同じ位置に置く骨組みの表示(3.7)。
 * 点滅させない(3.3)。読み上げは、まとまりの側で「読み込み中」と伝えるので、ここは隠す
 */
export function Skeleton({ shape = "line" }: SkeletonProps): ReactNode {
  return <span aria-hidden="true" className={`block bg-washi-deep ${shapes[shape]}`} />;
}
