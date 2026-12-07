"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";

export type ErrorStateProps = {
  /** 何ができなかったかを 1 文で。例: 「献立を読み込めませんでした」 */
  title: string;
  description?: string;
  /** 問い合わせ番号。出すかどうかは呼ぶ側が code で決める(画面の共通仕様の 4.3、4.7) */
  requestId?: string | null;
  onRetry: () => void;
  retryLabel?: string;
};

/** 読み込めなかった場所に出す表示。ヘッダーと、読み込めたほかの場所は出したままにする(3.7) */
export function ErrorState({ title, description, requestId, onRetry, retryLabel = "もう一度" }: ErrorStateProps): ReactNode {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-paper px-6 py-8 text-center shadow-soft">
      <p className="text-lg font-bold">{title}</p>
      {description && <p className="text-ink-soft">{description}</p>}
      {requestId && <RequestId value={requestId} />}
      <Button variant="secondary" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  );
}

/** 問い合わせ番号は省かずに全部を出し、写すボタンを横に置く(4.7) */
function RequestId({ value }: { value: string }): ReactNode {
  const [isCopied, setIsCopied] = useState(false);
  const copy = (): void => {
    // 写せない環境(権限がない、http で開いている)では、番号を手で写してもらう
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(value).then(
      () => setIsCopied(true),
      () => setIsCopied(false),
    );
  };
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-ink-soft">
      <span className="break-all">問い合わせ番号: {value}</span>
      <Button variant="subtle" onClick={copy}>
        {isCopied ? "写しました" : "番号を写す"}
      </Button>
    </div>
  );
}
