import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Spinner } from "@/components/ui/Spinner";

const meta = {
  title: "部品/Spinner",
  component: Spinner,
} satisfies Meta<typeof Spinner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Small: Story = { name: "小", args: { size: "small" } };
export const Large: Story = { name: "大", args: { size: "large", label: "読み込み中" } };
