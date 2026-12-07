import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import { ToastStack } from "@/components/ui/ToastStack";

// 3 つ積んだ状態を見本にする(画面の共通仕様の 3.14)。数を絞るのは useToast が受け持つ
const meta = {
  title: "部品/ToastStack",
  component: ToastStack,
  args: {
    onClose: fn(),
    items: [
      { id: "1", tone: "success", message: "招待のリンクを写しました" },
      { id: "2", tone: "error", message: "この操作をする権限がありません" },
      { id: "3", tone: "success", message: "親子丼を、夕食に足しました" },
    ],
  },
} satisfies Meta<typeof ToastStack>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ThreeItems: Story = { name: "3 つ" };
