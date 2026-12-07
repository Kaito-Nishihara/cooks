import type { ReactNode } from "react";
import { themeTokens } from "./themeTokens";

// 説明のページで使う見本の並び。値は themeTokens が globals.css から読む。
// 見本の色は CSS の変数で付ける。クラスの名前を組み立てると、Tailwind が CSS を作らないためである

export function ColorSwatches(): ReactNode {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3" aria-label="色">
      {themeTokens("color").map(({ name, value }) => (
        <li key={name} className="flex items-center gap-3">
          <span
            className="h-12 w-12 rounded-sm border border-line-strong"
            style={{ backgroundColor: `var(--color-${name})` }}
          />
          <span>
            <code className="font-bold">{name}</code>
            <br />
            <span className="text-sm text-ink-soft">{value}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function TextSizes(): ReactNode {
  return (
    <ul className="grid gap-4" aria-label="文字の大きさ">
      {themeTokens("text").map(({ name, value }) => (
        <li key={name}>
          <span className="text-sm text-ink-soft">
            text-{name}({value})
          </span>
          <p style={{ fontSize: `var(--text-${name})`, lineHeight: `var(--text-${name}--line-height)` }}>
            親子丼のレシピを探す
          </p>
        </li>
      ))}
    </ul>
  );
}

export function Fonts(): ReactNode {
  return (
    <ul className="grid gap-4" aria-label="書体">
      {themeTokens("font").map(({ name, value }) => (
        <li key={name}>
          <span className="text-sm text-ink-soft">
            font-{name}({value})
          </span>
          <p style={{ fontFamily: `var(--font-${name})`, fontSize: "var(--text-xl)" }}>
            鶏むね肉 250g、熱量 312 kcal
          </p>
        </li>
      ))}
    </ul>
  );
}

export function RadiiAndShadows(): ReactNode {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 md:grid-cols-3" aria-label="角と影">
      {themeTokens("radius").map(({ name, value }) => (
        <li key={`radius-${name}`} className="grid gap-2">
          <span className="h-16 border border-line-strong bg-paper" style={{ borderRadius: `var(--radius-${name})` }} />
          <code>rounded-{name}({value})</code>
        </li>
      ))}
      {themeTokens("shadow").map(({ name, value }) => (
        <li key={`shadow-${name}`} className="grid gap-2">
          <span className="h-16 rounded-card bg-paper" style={{ boxShadow: `var(--shadow-${name})` }} />
          <code>shadow-{name}</code>
          <span className="text-sm text-ink-soft">{value}</span>
        </li>
      ))}
    </ul>
  );
}

// 余白は Tailwind の標準の刻み(1 が 4px)のうち、3.3 の 8 つだけを使う。刻みの値は --spacing から読む
const spacingSteps = [1, 2, 3, 4, 6, 8, 12, 16];

export function Spacing(): ReactNode {
  return (
    <ul className="grid gap-3" aria-label="余白">
      {spacingSteps.map((step) => (
        <li key={step} className="flex items-center gap-3">
          <code className="w-12">{step}</code>
          <span className="h-4 bg-shu" style={{ width: `calc(var(--spacing) * ${step})` }} />
        </li>
      ))}
    </ul>
  );
}
