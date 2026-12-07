// AC-UI-56 ui の部品のファイルごとに、同じ名前の見本(.stories.tsx)がある(画面の共通仕様の 3.14)
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const dir = import.meta.dirname;
const components = readdirSync(dir).filter((name) => /^[A-Z]\w*\.tsx$/.test(name) && !name.endsWith(".stories.tsx"));

describe("AC-UI-56 ui の部品に見本がある", () => {
  it("部品が 1 つ以上ある", () => {
    expect(components.length).toBeGreaterThan(0);
  });

  it.each(components)("%s に見本がある", (name) => {
    expect(existsSync(join(dir, name.replace(/\.tsx$/, ".stories.tsx")))).toBe(true);
  });
});
