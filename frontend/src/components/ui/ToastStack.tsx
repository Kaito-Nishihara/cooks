import type { ReactNode } from "react";
import { Toast, type ToastTone } from "@/components/ui/Toast";

export type ToastStackItem = {
  id: string;
  tone: ToastTone;
  message: string;
  requestId?: string | null;
};

export type ToastStackProps = {
  items: readonly ToastStackItem[];
  onClose: (id: string) => void;
};

/** 通知を画面の下の中央に積む。並べる数を絞るのは、呼ぶ側(useToast)が受け持つ(画面の共通仕様の 3.6) */
export function ToastStack({ items, onClose }: ToastStackProps): ReactNode {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center gap-2 px-4">
      {items.map((item) => (
        <Toast key={item.id} tone={item.tone} message={item.message} requestId={item.requestId} onClose={() => onClose(item.id)} />
      ))}
    </div>
  );
}
