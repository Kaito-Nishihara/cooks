"use client";

import { useEffect, useId, useRef, type KeyboardEvent, type MouseEvent, type ReactNode, type SyntheticEvent } from "react";

const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])";

export type DialogProps = {
  isOpen: boolean;
  title: string;
  /** Esc キーと、枠の外を押したときにも呼ぶ。閉じるかどうかは呼ぶ側が isOpen で決める */
  onClose: () => void;
  children: ReactNode;
  /** 下に並べるボタン */
  actions?: ReactNode;
};

/**
 * 重ねて出す枠。HTML の <dialog> を showModal() で開き、フォーカスを中に閉じ込める動きと、
 * Esc キーで閉じる動きを、ブラウザに任せる(画面の共通仕様の 3.6)。
 * 開いたときのフォーカスは、中の最初の操作できる要素か、autoFocus を付けた要素に移る
 */
export function Dialog({ isOpen, title, onClose, children, actions }: DialogProps): ReactNode {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !isOpen) return;
    // 閉じたら、開いたボタンへフォーカスを戻す
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    // 開いている間、後ろの本文をスクロールさせない
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      if (dialog.open) dialog.close();
      opener?.focus();
    };
  }, [isOpen]);

  // Esc キーで閉じるのはブラウザの動きだが、isOpen とずれないように、閉じるかは呼ぶ側に決めさせる
  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>): void => {
    event.preventDefault();
    onClose();
  };

  // showModal() は後ろの本文を操作できなくするが、最後の要素から Tab キーを押すと、フォーカスがブラウザの画面の外へ出る。
  // 端で折り返して、フォーカスをダイアログの中にとどめる(AC-UI-11)
  const handleKeyDown = (event: KeyboardEvent<HTMLDialogElement>): void => {
    if (event.key !== "Tab") return;
    const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((element) => !element.hasAttribute("disabled"));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  // 枠の外(背景)を押したときは、<dialog> そのものが押された扱いになる
  const handleClick = (event: MouseEvent<HTMLDialogElement>): void => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onKeyDown={handleKeyDown}
      onClick={handleClick}
      className="m-auto w-full max-w-dialog rounded-card bg-paper p-0 text-ink shadow-float backdrop:bg-ink/40"
    >
      {/* 中の余白を、背景を押した判定に含めないよう、余白は内側の要素に持たせる */}
      <div className="flex flex-col gap-4 p-6">
        <h2 id={titleId} className="text-xl font-bold">
          {title}
        </h2>
        <div>{children}</div>
        {actions && <div className="flex flex-wrap justify-end gap-2">{actions}</div>}
      </div>
    </dialog>
  );
}
