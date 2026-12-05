import type { Preview } from "@storybook/nextjs-vite";
import "../src/app/globals.css";

const preview: Preview = {
  parameters: {
    // 合否は Playwright の axe の検査で決める。見本帳では、違反を見えるようにするだけにする(3.14)
    a11y: { test: "todo" },
    layout: "padded",
  },
};

export default preview;
