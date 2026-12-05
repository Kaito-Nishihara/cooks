// lint の決まり。「共通設計: 画面の共通仕様」の 3.13 の「頼ってよい向き」と、テーマにない値を見つける。
// 道具を ESLint の no-restricted-* だけにした理由は、決定の記録 0067 に書く。
// 確かめ方は eslint.config.test.ts にある。
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

// 色の値(#fff、#c0392b、rgb(、rgba()と、角括弧で値を書いたクラス(p-[13px])
const themeEscape = "/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\\b|rgba?\\(|[a-z0-9]-\\[/";
const themeRules = [
  {
    selector: `Literal[value=${themeEscape}]`,
    message: "色の値と、角括弧で値を書いたクラスを使わない。テーマの名前で書く(画面の共通仕様の 3.1、3.13)。",
  },
  {
    selector: `TemplateElement[value.raw=${themeEscape}]`,
    message: "色の値と、角括弧で値を書いたクラスを使わない。テーマの名前で書く(画面の共通仕様の 3.1、3.13)。",
  },
];

const fetchMessage = "fetch を呼ぶのは src/api/client.ts だけにする(画面の共通仕様の 3.13)。";
const storageMessage = "localStorage を読み書きするのは src/hooks/ だけにする(画面の共通仕様の 3.13)。";

/**
 * 置き場ごとの決まりを 1 つの設定にまとめる。
 * ESLint は、同じ規則を後の設定で上書きする(足し合わせない)ため、置き場ごとに全部の値をここで組み立てる。
 */
function layer({ files, allowed, extraPatterns = [], fetch = false, storage = false, browser = true, theme = false }) {
  const globals = [];
  const properties = [];
  if (!fetch) {
    globals.push({ name: "fetch", message: fetchMessage });
    properties.push(
      { object: "window", property: "fetch", message: fetchMessage },
      { object: "globalThis", property: "fetch", message: fetchMessage },
    );
  }
  if (!storage) {
    globals.push({ name: "localStorage", message: storageMessage }, { name: "sessionStorage", message: storageMessage });
    properties.push(
      { object: "window", property: "localStorage", message: storageMessage },
      { object: "window", property: "sessionStorage", message: storageMessage },
    );
  }
  if (!browser) {
    for (const name of ["window", "document", "navigator", "location"]) {
      globals.push({ name, message: "src/domain/ からブラウザの API を使わない。引数と戻り値だけで完結させる。" });
    }
  }
  return {
    files,
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...extraPatterns,
            {
              // 置き場の外は、@/ から書く。../ で上へたどると、向きの決まりを確かめられない
              regex: "^\\.\\./",
              message: "親のディレクトリは @/ から読み込む。",
            },
            {
              // 例: allowed が hooks と api なら ^@/(?!(?:hooks|api)/) になる
              regex: `^@/(?!(?:${allowed.join("|")})/)`,
              message: `この置き場から読み込んでよいのは ${allowed.join("、")} だけである(画面の共通仕様の 3.13)。`,
            },
          ],
        },
      ],
      "no-restricted-globals": ["error", ...globals],
      "no-restricted-properties": ["error", ...properties],
      "no-restricted-syntax": theme ? ["error", ...themeRules] : "off",
    },
  };
}

const frameworkMessage = "src/domain/ から React と Next.js を使わない。";

const config = [
  { ignores: [".next/", "out/", "node_modules/", "next-env.d.ts", "test-results/", "playwright-report/", "storybook-static/"] },
  ...nextCoreWebVitals,
  ...nextTypescript,
  { rules: { "@typescript-eslint/no-explicit-any": "error" } },
  layer({ files: ["src/app/**"], allowed: ["components", "hooks", "domain", "schema"], theme: true }),
  layer({
    files: ["src/components/**"],
    allowed: ["components/ui", "components/layout", "hooks", "domain", "schema"],
    theme: true,
  }),
  // ui は業務を知らない。ほかの ui だけに頼る
  layer({ files: ["src/components/ui/**"], allowed: ["components/ui"], theme: true }),
  // 見本は部品に渡す値だけで作り、hooks と api を読み込まない(AC-UI-57)
  layer({
    files: ["src/components/layout/**/*.stories.tsx"],
    allowed: ["components/ui", "components/layout", "domain", "schema"],
    theme: true,
  }),
  layer({ files: ["src/hooks/**"], allowed: ["hooks", "api", "domain", "schema"], storage: true }),
  layer({ files: ["src/api/**"], allowed: ["api"] }),
  layer({ files: ["src/api/client.ts"], allowed: ["api"], fetch: true }),
  layer({ files: ["src/schema/**"], allowed: ["schema", "domain"] }),
  layer({
    files: ["src/domain/**"],
    allowed: ["domain"],
    browser: false,
    // next/link のような下の階層も止める
    extraPatterns: [{ regex: "^(react|react-dom|next)(/|$)", message: frameworkMessage }],
  }),
];

export default config;
