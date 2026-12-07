import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Checkbox } from "@/components/ui/Checkbox";

// 付いていない、付いている、使えないを 1 つずつ見本にする(画面の共通仕様の 3.14)
const meta = {
  title: "部品/Checkbox",
  component: Checkbox,
  args: { label: "パスワードを表示する" },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unchecked: Story = { name: "付いていない" };
export const Checked: Story = { name: "付いている", args: { defaultChecked: true } };
export const Disabled: Story = { name: "使えない", args: { disabled: true } };
