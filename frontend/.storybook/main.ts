import type { StorybookConfig } from "@storybook/nextjs-vite";

// 部品と色の見本帳(画面の共通仕様の 3.14、決定の記録 0065、0068)。
// 載せるのは、.storybook/ の説明のページと、src/components/ の見本だけである
const config: StorybookConfig = {
  framework: "@storybook/nextjs-vite",
  stories: ["./*.mdx", "../src/components/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  core: { disableTelemetry: true },
};

export default config;
