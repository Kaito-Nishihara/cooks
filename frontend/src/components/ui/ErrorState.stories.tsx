import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { ErrorState } from "@/components/ui/ErrorState";

// 問い合わせ番号がないものと、あるものを 1 つずつ見本にする(画面の共通仕様の 3.14)
const meta = {
  title: "部品/ErrorState",
  component: ErrorState,
  args: {
    title: "献立を読み込めませんでした",
    description: "しばらくしてから、もう一度お試しください。",
    onRetry: fn(),
  },
} satisfies Meta<typeof ErrorState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = { name: "ふつう" };
export const WithRequestId: Story = {
  name: "問い合わせ番号がある",
  args: { requestId: "0192f3a1-7c2e-7b4d-9a10-3f5e8c2d1b07" },
};
