import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { IconButton } from "@/components/ui/IconButton";

// 絵の集まりは未決(画面の共通仕様の 8 章)。決まるまでは、文字で絵の代わりにする
const meta = {
  title: "部品/IconButton",
  component: IconButton,
  args: { label: "人数を増やす", children: <span aria-hidden="true">+</span> },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = { name: "ふつう" };
export const Pressed: Story = { name: "押してある", args: { label: "お気に入り", isPressed: true, children: <span aria-hidden="true">★</span> } };
export const Disabled: Story = { name: "使えない", args: { disabled: true } };
