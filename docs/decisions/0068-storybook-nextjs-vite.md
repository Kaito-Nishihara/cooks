# 0068 Storybook 11 を、Vite を使う Next.js 向けの組み込みで動かす

決めた日: 2026-12-05

## 状況

決定の記録 0065 で、部品と色の見本帳に Storybook を使うことを決めた。
「共通設計: 画面の共通仕様」の 8 章で、Storybook の版と、Next.js とのつなぎ方を、開発の土台を作るときに決めることにしていた。
画面は Next.js 16、Tailwind CSS 4(決定の記録 0066)、React 19 である。

## 決めたこと

Storybook 11 を、`@storybook/nextjs-vite` の組み込みで動かす。

## 理由

- `@storybook/nextjs-vite` の 11 は、Next.js 15 と 16、React 19 に合う(npm の peerDependencies で確かめた)。
- Vite は、`globals.css` を `?raw` で文字のまま読める。色、書体、余白の説明のページが、テーマの値を書き写さずに読める(3.14)。
- Tailwind の版 4 の PostCSS の部品を、Next.js と同じ `postcss.config.mjs` から読む。設定が 1 つで済む。

## 却下した案

- **`@storybook/nextjs`(webpack を使う組み込み)**: Next.js の 16 は Turbopack で書き出す。見本帳だけ webpack になり、CSS の読み方の違いを 2 通り確かめることになる。
- **`@storybook/react-vite`(Next.js を知らない組み込み)**: `next/link` などを使う部品の見本で、Next.js の代役を自分で書くことになる。

## 影響

- テーマは `@theme static` で書く。使っていない値も CSS の変数として出し、説明のページが変数で見本の色を付けるためである。
- 見本帳は `npm run storybook` で起動し、`npm run build-storybook` で `storybook-static/` に書き出す。手元では `docker compose -f frontend/compose.yaml run --rm --service-ports node run storybook` で、`http://localhost:6006` を開く。
- 書き出したものは、アプリの書き出し(`out/`)に入れない。GitHub Pages への公開は、CI の Issue(#52)で組む。
- Storybook か Next.js の大きい版が上がり、組み込みが合わなくなったときは、この決定を見直す。
