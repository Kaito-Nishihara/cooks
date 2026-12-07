"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { focusRing } from "@/components/ui/buttonStyles";

export type ToastTone = "success" | "error";

export type ToastProps = {
  tone: ToastTone;
  message: string;
  /** エラーのときに出す問い合わせ番号(画面の共通仕様の 4.7) */
  requestId?: string | null;
  onClose: () => void;
};

/** 成功の通知が消えるまでの時間。エラーは閉じるまで残す(3.6) */
export const SUCCESS_TOAST_MS = 5_000;

// 白の文字は、ink と shu-deep のどちらの地でも 4.5 以上(3.1)
const tones: Record<ToastTone, { className: string; role: "status" | "alert" }> = {
  success: { className: "bg-ink", role: "status" },
  error: { className: "bg-shu-deep", role: "alert" },
};

/**
 * 今した操作の結果を知らせる通知。種類は、絵と文で示す。
 * フォーカスが中にある間と、マウスが載っている間は、消えるまでの時間を数えない(3.6)
 */
export function Toast({ tone, message, requestId, onClose }: ToastProps): ReactNode {
  const [isPaused, setIsPaused] = useState(false);
  const remaining = useRef(SUCCESS_TOAST_MS);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (tone !== "success" || isPaused) return;
    const startedAt = Date.now();
    const timer = setTimeout(() => onCloseRef.current(), remaining.current);
    return () => {
      clearTimeout(timer);
      // 止めたときは、残りの時間を覚えておき、再び数えるときに使う
      remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt));
    };
  }, [tone, isPaused]);

  const { className, role } = tones[tone];
  return (
    <div
      role={role}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsPaused(false);
      }}
      className={`pointer-events-auto flex w-full max-w-dialog items-start gap-3 rounded-card px-4 py-3 text-white shadow-float ${className}`}
    >
      <ToastMark tone={tone} />
      <div className="min-w-0 flex-1 py-2">
        <p>{message}</p>
        {requestId && <p className="text-xs break-all">問い合わせ番号: {requestId}</p>}
      </div>
      <button
        type="button"
        aria-label="通知を閉じる"
        onClick={onClose}
        className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10 ${focusRing} focus-visible:outline-tamago`}
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-none stroke-current stroke-2">
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>
    </div>
  );
}

/** 種類を色だけで示さないための絵。文と一緒に読まれるので、絵そのものは読み上げない */
function ToastMark({ tone }: { tone: ToastTone }): ReactNode {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-3 size-5 shrink-0 fill-none stroke-current stroke-2">
      {tone === "success" ? <path d="M3 8.5l3.2 3L13 4.5" /> : <path d="M8 3v6.5M8 12v1" />}
    </svg>
  );
}
