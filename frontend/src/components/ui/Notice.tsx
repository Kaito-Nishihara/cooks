import type { ReactNode } from "react";

export type NoticeTone = "info" | "success" | "warning" | "error";

export type NoticeProps = {
  tone?: NoticeTone;
  children: ReactNode;
  /** 文の右に置く操作。例: 「もう一度」のボタン */
  action?: ReactNode;
};

// 種類は、左の太い線の色と、先頭の語で示す。色だけで示さない(画面の共通仕様の 3.6)。
// 文字は、どの地でも ink にする。soft の地に、地と同じ系統の色の文字を置かない(3.1)
const tones: Record<NoticeTone, { label: string; className: string }> = {
  info: { label: "お知らせ", className: "border-wood bg-paper" },
  success: { label: "できました", className: "border-mitsuba bg-mitsuba-soft" },
  warning: { label: "注意", className: "border-tamago bg-tamago-soft" },
  error: { label: "エラー", className: "border-shu-deep bg-shu-soft" },
};

/** その画面にいる間ずっと知っておくべきことを、関わる内容のすぐ上に出す。今した操作の結果は Toast にする */
export function Notice({ tone = "info", children, action }: NoticeProps): ReactNode {
  const { label, className } = tones[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex flex-wrap items-start gap-3 rounded-card border-l-4 px-4 py-3 text-ink shadow-soft ${className}`}
    >
      <span className="font-bold whitespace-nowrap">{label}</span>
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}
