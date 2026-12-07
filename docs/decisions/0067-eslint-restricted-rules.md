# 0067 頼ってよい向きとテーマにない値を、ESLint の標準の規則で確かめる

決めた日: 2026-12-05

## 状況

「共通設計: 画面の共通仕様」の 3.13 は、ディレクトリごとに頼ってよい向きを決め、`fetch` と `localStorage` を使う場所を絞り、色の値と角括弧のクラスを禁じている。
8 章で、これを確かめる道具を、開発の土台を作るときに決めることにしていた。
受け入れ条件の `AC-UI-04`、`AC-UI-53`、`AC-UI-54` を、lint で確かめる。

## 決めたこと

ESLint の標準の規則(`no-restricted-imports`、`no-restricted-globals`、`no-restricted-properties`、`no-restricted-syntax`)だけで確かめ、置き場ごとの値を `eslint.config.mjs` の 1 つの関数で組み立てる。

## 理由

- 足す部品がない。Next.js の lint の設定(`eslint-config-next`)に入っている ESLint だけで動く。
- 読み込みの向きは、`no-restricted-imports` の正規表現(`^@/(?!(?:hooks|api)/)`)で、置き場ごとに「頼ってよいもの」だけを並べて書ける。表の行と設定の行が 1 対 1 になる。
- 決まりが働くことを、`eslint.config.test.ts` で、違反する書き方と許す書き方を lint にかけて確かめられる。

## 却下した案

- **`eslint-plugin-boundaries` を使う**: 向きの決まりは書きやすいが、`fetch` と `localStorage` と色の値には別の規則が要り、道具が 2 つになる。部品を 1 つ足し、その版の追従も要る。
- **`dependency-cruiser` を使う**: 読み込みの向きには強いが、`fetch` の呼び出しと色の値は見られない。lint とは別のコマンドが増える。

## 影響

- 親のディレクトリへの相対の読み込み(`../`)を禁じ、置き場の外は `@/` から書く。相対のパスでは、向きを正規表現で確かめられないためである。
- ESLint は同じ規則を後の設定で上書きするので、置き場の規則は、関数でまとめて作る。規則を 1 つ足すときも、関数を直す。
- 色の値は、`.ts` と `.tsx` の文字列だけを見る。`globals.css` はテーマの置き場なので見ない。
- ESLint は 9 を使う。`eslint-config-next` が頼る部品(`eslint-plugin-react` など)が 10 で動くかを、まだ確かめていないためである。確かめたら上げる。
