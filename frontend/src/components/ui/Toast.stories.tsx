import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState, type ReactNode } from "react";
import { Toast, type ToastProps } from "@/components/ui/Toast";

// 成功、エラー、問い合わせ番号つきのエラーを 1 つずつ見本にする(画面の共通仕様の 3.14)。
// 閉じると「閉じました」に替わるので、消える時間をブラウザのテストで確かめられる(AC-UI-45)
function Closable(props: Omit<ToastProps, "onClose">): ReactNode {
  const [isOpen, setIsOpen] = useState(true);
  return isOpen ? <Toast {...props} onClose={() => setIsOpen(false)} /> : <p>閉じました</p>;
}

const meta = {
  title: "部品/Toast",
  component: Closable,
  args: { tone: "success", message: "親子丼を、夕食に足しました" },
} satisfies Meta<typeof Closable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = { name: "成功" };
export const ErrorTone: Story = { name: "エラー", args: { tone: "error", message: "保存できませんでした。" } };
export const WithRequestId: Story = {
  name: "問い合わせ番号がある",
  args: { tone: "error", message: "うまく処理できませんでした。", requestId: "0192f3a1-7c2e-7b4d-9a10-3f5e8c2d1b07" },
};
