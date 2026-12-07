import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/ui/Button";

// 種類 4 つと、使えない、処理中を 1 つずつ見本にする(画面の共通仕様の 3.14)
const meta = {
  title: "部品/Button",
  component: Button,
  args: { children: "保存する" },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { name: "主", args: { variant: "primary" } };
export const Secondary: Story = { name: "副", args: { variant: "secondary", children: "献立に追加する" } };
export const Subtle: Story = { name: "控えめ", args: { variant: "subtle", children: "やめる" } };
export const Danger: Story = { name: "取り消せない操作", args: { variant: "danger", children: "元に戻す" } };
export const Disabled: Story = { name: "使えない", args: { disabled: true } };
export const Busy: Story = { name: "処理中", args: { isBusy: true } };
