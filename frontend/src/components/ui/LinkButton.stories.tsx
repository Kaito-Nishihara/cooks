import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { LinkButton } from "@/components/ui/LinkButton";

// 見た目の種類は Button と同じ。固有の状態はない(画面の共通仕様の 3.6)
const meta = {
  title: "部品/LinkButton",
  component: LinkButton,
  args: { href: "#", children: "レシピ一覧へ" },
} satisfies Meta<typeof LinkButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { name: "主", args: { variant: "primary", children: "登録する" } };
export const Secondary: Story = { name: "副", args: { variant: "secondary" } };
export const Subtle: Story = { name: "控えめ", args: { variant: "subtle" } };
export const Danger: Story = { name: "取り消せない操作", args: { variant: "danger", children: "退会の手続きへ" } };
