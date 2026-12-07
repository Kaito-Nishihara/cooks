import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TextField } from "@/components/ui/TextField";

// ふつう、必須と補足、エラーがある、読み取り専用、パスワード、数を 1 つずつ見本にする(画面の共通仕様の 3.14)
const meta = {
  title: "部品/TextField",
  component: TextField,
  args: { label: "メールアドレス", kind: "email", name: "email" },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = { name: "ふつう" };
export const RequiredWithHelp: Story = {
  name: "必須と補足",
  args: { label: "表示名", kind: "text", name: "displayName", isRequired: true, help: "50 文字まで。レシピ帳のメンバーに表示されます" },
};
export const WithError: Story = {
  name: "エラーがある",
  args: {
    isRequired: true,
    defaultValue: "ｍｉｓａｋｉ＠ｅｘａｍｐｌｅ．ｃｏｍ",
    error: "メールアドレスの形が正しくありません。半角の英数字と記号で入れてください。",
  },
};
export const ReadOnly: Story = { name: "読み取り専用", args: { defaultValue: "misaki@example.com", readOnly: true } };
export const Password: Story = {
  name: "パスワード",
  args: { label: "パスワード", kind: "password", name: "password", isRequired: true, help: "12 文字以上" },
};
export const NumberKind: Story = { name: "数", args: { label: "分量", kind: "number", name: "amount", defaultValue: "250" } };
