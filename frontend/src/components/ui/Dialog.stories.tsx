import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

// 開いている状態を見本にする(画面の共通仕様の 3.14)。
// 開くボタンから開き、閉じるとフォーカスがそのボタンへ戻ることを、ブラウザのテストで確かめる
function Opener({ isInitiallyOpen }: { isInitiallyOpen: boolean }): ReactNode {
  const [isOpen, setIsOpen] = useState(isInitiallyOpen);
  const close = (): void => setIsOpen(false);
  return (
    <>
      <Button variant="subtle" onClick={() => setIsOpen(true)}>
        ダイアログを開く
      </Button>
      <Dialog
        isOpen={isOpen}
        title="ほかの人が先に変更しました"
        onClose={close}
        actions={
          <>
            <Button variant="subtle" onClick={close}>
              相手の内容を読み込む
            </Button>
            <Button variant="danger" onClick={close}>
              自分の内容で上書きする
            </Button>
          </>
        }
      >
        <p>12:31 に保存された内容があります。あなたの変更は、まだ保存されていません。</p>
      </Dialog>
    </>
  );
}

const meta = {
  title: "部品/Dialog",
  component: Opener,
  args: { isInitiallyOpen: true },
} satisfies Meta<typeof Opener>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = { name: "開いている" };
export const Closed: Story = { name: "閉じている", args: { isInitiallyOpen: false } };
