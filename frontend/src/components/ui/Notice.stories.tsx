import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";

// 種類 4 つと、操作を持つものを 1 つずつ見本にする(画面の共通仕様の 3.14)
const meta = {
  title: "部品/Notice",
  component: Notice,
  args: { children: "元のレシピが更新されています。" },
} satisfies Meta<typeof Notice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = { name: "情報", args: { tone: "info" } };
export const Success: Story = {
  name: "成功",
  args: { tone: "success", children: "パスワードを変えました。ほかの端末はログアウトされました。" },
};
export const Warning: Story = { name: "注意", args: { tone: "warning", children: "このレシピ帳では、見ることだけができます。" } };
export const ErrorTone: Story = {
  name: "エラー",
  args: { tone: "error", children: "メールアドレスかパスワードが違います。" },
};
export const WithAction: Story = {
  name: "操作がある",
  args: {
    tone: "warning",
    children: "ほかの人が先に変更しました。保存していません。",
    action: <Button variant="subtle">内容を確かめる</Button>,
  },
};
