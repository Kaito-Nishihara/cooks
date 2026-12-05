// lint の決まりが、画面の共通仕様の 3.13 の向きと、テーマにない値を見つけることを確かめる。
// 決まりそのものは eslint.config.mjs にある。
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const eslint = new ESLint({ cwd: import.meta.dirname });

// この決まりで使う規則だけを見る。ほかの規則(使っていない変数など)の指摘は数えない
const restrictingRules = new Set([
  "no-restricted-syntax",
  "no-restricted-globals",
  "no-restricted-imports",
  "no-restricted-properties",
]);

async function violations(filePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  if (result === undefined) throw new Error(`${filePath} の lint の結果がない`);
  return result.messages
    .filter((message) => message.ruleId !== null && restrictingRules.has(message.ruleId))
    .map((message) => message.message);
}

describe("AC-UI-04 色の値と、角括弧で値を書いたクラスを見つける", () => {
  it.each([
    ["src/components/ui/Box.tsx", 'export const c = "bg-[#c0392b]";'],
    ["src/components/ui/Box.tsx", 'export const s = { color: "#c0392b" };'],
    ["src/app/page.tsx", 'export const s = { color: "#fff" };'],
    ["src/app/page.tsx", 'export const s = { color: "rgb(1, 2, 3)" };'],
    ["src/components/layout/Header.tsx", 'export const c = "p-[13px]";'],
    ["src/components/layout/Header.tsx", "export const c = (x: string) => `p-[13px] ${x}`;"],
  ])("%s の %s を指摘する", async (filePath, code) => {
    expect(await violations(filePath, code)).not.toEqual([]);
  });

  it("テーマの名前で書いたクラスは指摘しない", async () => {
    expect(
      await violations("src/components/ui/Box.tsx", 'export const c = "bg-shu text-white p-4";'),
    ).toEqual([]);
  });
});

describe("AC-UI-53 fetch と、API のクライアントを読み込む場所を絞る", () => {
  it.each([
    ["src/app/page.tsx", 'export const f = () => fetch("/api/me");'],
    ["src/components/layout/Header.tsx", 'export const f = () => fetch("/api/me");'],
    ["src/hooks/useSession.ts", 'export const f = () => fetch("/api/me");'],
    ["src/hooks/useSession.ts", 'export const f = () => window.fetch("/api/me");'],
    ["src/app/page.tsx", 'import { getMe } from "@/api/auth";\nexport const f = getMe;'],
    ["src/components/ui/Box.tsx", 'import { getMe } from "@/api/auth";\nexport const f = getMe;'],
  ])("%s の %s を指摘する", async (filePath, code) => {
    expect(await violations(filePath, code)).not.toEqual([]);
  });

  it("hooks から API のクライアントを読み込むのは指摘しない", async () => {
    expect(
      await violations("src/hooks/useSession.ts", 'import { getMe } from "@/api/auth";\nexport const f = getMe;'),
    ).toEqual([]);
  });

  it("API のクライアントの中の fetch は指摘しない", async () => {
    expect(await violations("src/api/client.ts", 'export const f = () => fetch("/api/me");')).toEqual([]);
  });
});

describe("AC-UI-54 domain から React、Next.js、ブラウザの API を使わない", () => {
  it.each([
    'import { useState } from "react";\nexport const f = useState;',
    'import Link from "next/link";\nexport const f = Link;',
    "export const f = () => window.innerWidth;",
    'export const f = () => localStorage.getItem("x");',
    'export const f = () => fetch("/api/me");',
  ])("%s を指摘する", async (code) => {
    expect(await violations("src/domain/scaleQuantity.ts", code)).not.toEqual([]);
  });

  it("ほかの domain を読み込むのは指摘しない", async () => {
    expect(
      await violations("src/domain/scaleQuantity.ts", 'import { round } from "@/domain/round";\nexport const f = round;'),
    ).toEqual([]);
  });
});

describe("頼ってよい向き(画面の共通仕様の 3.13)", () => {
  it.each([
    ["src/components/ui/Box.tsx", 'import { useSession } from "@/hooks/useSession";\nexport const f = useSession;'],
    ["src/components/ui/Box.tsx", 'import { Header } from "@/components/layout/Header";\nexport const f = Header;'],
    ["src/api/auth.ts", 'import { round } from "@/domain/round";\nexport const f = round;'],
    ["src/schema/loginForm.ts", 'import { getMe } from "@/api/auth";\nexport const f = getMe;'],
    ["src/hooks/useSession.ts", 'import { Button } from "@/components/ui/Button";\nexport const f = Button;'],
    ["src/components/layout/Header.tsx", 'import { getMe } from "../../api/auth";\nexport const f = getMe;'],
    ["src/app/page.tsx", 'export const f = () => localStorage.getItem("x");'],
  ])("%s の %s を指摘する", async (filePath, code) => {
    expect(await violations(filePath, code)).not.toEqual([]);
  });

  it.each([
    ["src/components/layout/Header.tsx", 'import { Button } from "@/components/ui/Button";\nexport const f = Button;'],
    ["src/components/ui/Dialog.tsx", 'import { Button } from "./Button";\nexport const f = Button;'],
    ["src/api/auth.ts", 'import type { paths } from "@/api/generated/auth";\nexport type P = paths;'],
    ["src/hooks/useCurrentBook.ts", 'export const f = () => localStorage.getItem("rb.currentBookId");'],
    ["src/app/page.tsx", 'import { useSession } from "@/hooks/useSession";\nexport const f = useSession;'],
  ])("%s の %s は指摘しない", async (filePath, code) => {
    expect(await violations(filePath, code)).toEqual([]);
  });
});

describe("AC-UI-57 ui と layout の見本が、hooks と api を読み込まない", () => {
  it.each([
    ["src/components/ui/Button.stories.tsx", 'import { useSession } from "@/hooks/useSession";\nexport const f = useSession;'],
    ["src/components/ui/Button.stories.tsx", 'import { getMe } from "@/api/auth";\nexport const f = getMe;'],
    ["src/components/layout/Header.stories.tsx", 'import { useSession } from "@/hooks/useSession";\nexport const f = useSession;'],
    ["src/components/layout/Header.stories.tsx", 'import { getMe } from "@/api/auth";\nexport const f = getMe;'],
  ])("%s の %s を指摘する", async (filePath, code) => {
    expect(await violations(filePath, code)).not.toEqual([]);
  });

  it("layout の見本が ui の部品を読み込むのは指摘しない", async () => {
    expect(
      await violations("src/components/layout/Header.stories.tsx", 'import { Button } from "@/components/ui/Button";\nexport const f = Button;'),
    ).toEqual([]);
  });
});
