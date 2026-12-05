import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Skeleton } from "@/components/ui/Skeleton";

const meta = {
  title: "部品/Skeleton",
  component: Skeleton,
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Line: Story = { name: "行", args: { shape: "line" } };
export const Box: Story = { name: "四角", args: { shape: "box" } };
