# おうちレシピ帖 仕様書

Claude Code が作ったレシピを、ブラウザで見て、直して、栄養の値を確かめるアプリの仕様書である。
このサイトは、リポジトリの `docs/` にある Markdown をそのまま表示している。

## 文書の一覧

| 文書 | 内容 |
|---|---|
| [要件定義](requirements.md) | 何を作るか、何を作らないか。機能ごとの受け入れ条件、技術構成、データモデル、API |
| [アーキテクチャ図](architecture.html) | サービスの構成、使う技術、保存するときの流れを絵にしたもの |
| [共通設計: API の共通仕様](design/common-api.md) | パス、JSON、エラーの形と種類、識別子、日時、件数の上限、一覧の分け方、改訂番号、OpenAPI の決まり |
| [共通設計: 認証、セッション、サービスの間の本人確認](design/common-auth.md) | パスワードの保存、セッションとクッキー、ログインの失敗の制限、ほかのサイトからの要求の拒み方、入口での確認、トークンと署名の鍵 |
| [共通設計: データベースの共通仕様](design/common-database.md) | データベースの分け方、名前と型、共通の列、JSON の列、行の消し方、インデックス、テーブルを変える手順、同時に書き込まれたときの守り方 |
| [共通設計: サービスの共通構成](design/common-service.md) | パッケージと層、共通するコードの持ち方、例外の変換、ログ、設定、稼働の確認、ほかのサービスの呼び出し方、テストの方針 |
| [共通設計: 画面の共通仕様](design/common-frontend.md) | 色と書体と余白、画面の幅の区切り、レイアウト、共通の部品、読み込み中と空とエラーと保存中の表し方、入力欄の検証、ログインの状態と画面の守り方、API を呼ぶクライアント、アクセシビリティ、ディレクトリと名前 |
| [共通設計: 実行環境](design/common-runtime.md) | 手元で使う道具、kind のクラスタ、入口の実装と振り分け、イメージ、マニフェスト、秘密の値、PostgreSQL、Compose での再現 |
| [画面設計: 画面の一覧と遷移](design/screens.md) | 画面の一覧とパス、URL の決まり、画面の間の遷移、ヘッダーの出し分け、ログインが要る画面と招待リンクの流れ、見つからないページ、各画面の骨組み |
| [画面一覧](screens/index.md) | 画面ごとのページ。広い幅での見た目の試作と、対応する機能設計へのリンク |
| [データ設計: 元のレシピ、食材マスタ、成分表](design/data-recipe.md) | レシピの JSON の全項目、単位と分量の表記、食材マスタ、換算率、成分表の入手と変換、データの検証、38 品の移行、写真と出典 |
| [機能設計: レシピ一覧と詳細](design/recipe-browse.md) | 一覧と詳細の項目と文言、検索の正規化、ジャンルと検索の語と URL の対応、人数の換算と分量の表記、編集済みの印と編集後の表示、写真の小さい版 |
| [機能設計: 栄養計算](design/nutrition.md) | 材料から栄養の値を出す式、丸め方と表示の桁、計算から除く材料と「概算値」の決まり、献立の合計、1 日の目安との比べ方 |
| [機能設計: 登録とログイン](design/auth.md) | 登録、ログイン、アカウントの画面と文言、`auth-service` の API の入力と出力、表示名とメールアドレスとパスワードの検証、利用者とセッションのテーブル、ドメインの決まり |
| [機能設計: レシピ帳とレシピの編集](design/recipe-edit.md) | レシピ帳の一覧と名前、役割を答える内部の API、編集の画面、自動保存、同時に編集したときの動き、編集内容の JSON の形、元のレシピへ重ねる決まり |
| [機能設計: 今日の献立](design/menu.md) | 献立の画面、料理を足す入口、日付の移動と「今日」の決め方、合計と割合と目安の見せ方、献立の取得と保存の API、テーブル、同時に編集したときの動き |
| [機能設計: 招待と共有](design/sharing.md) | メンバーの一覧と役割の変更、メンバーを外す操作と抜ける操作、招待の作成と取り消し、招待の文字列の作り方、招待の確認と参加、立場ごとの API の状態 |
| [開発の進め方: Claude Code のハーネス](design/dev-harness.md) | 自動で走らせる検査、許可の設定、Skill、受け入れ条件とテストの対応、CI、実装の Issue の立て方 |
| [デザイン: アプリのメインアイコン](design/app-icon.md) | 絵柄の候補の見比べ、形と余白と色の決まり、ロゴの組み方、書き出す大きさと形式、置き場、使ってよい形 |
| [決定の記録 0001](decisions/0001-revision-in-body.md) | 改訂番号を要求の本文で渡す |
| [決定の記録 0002](decisions/0002-no-api-version.md) | API のパスに版の番号を入れない |
| [決定の記録 0003](decisions/0003-cursor-pagination.md) | 一覧をカーソルで分けて返す |
| [決定の記録 0004](decisions/0004-session-cookie.md) | ログインの状態を、サーバー側のセッションとクッキーで持つ |
| [決定の記録 0005](decisions/0005-internal-jwt.md) | サービスの間では、署名付きトークンで本人を伝える |
| [決定の記録 0006](decisions/0006-bcrypt.md) | パスワードのハッシュに bcrypt を使う |
| [決定の記録 0007](decisions/0007-one-postgres-three-databases.md) | PostgreSQL のサーバーを 1 つにし、データベースをサービスごとに分ける |
| [決定の記録 0008](decisions/0008-physical-delete.md) | 行を消すときは、実際に消す |
| [決定の記録 0009](decisions/0009-shared-library.md) | サービスに共通するコードを 1 つのライブラリにまとめる |
| [決定の記録 0010](decisions/0010-in-service-scheduler.md) | 期限が切れた行を、サービスの中の定期の処理で消す |
| [決定の記録 0011](decisions/0011-maven.md) | サービスのビルドに Maven を使う |
| [決定の記録 0012](decisions/0012-domain-centered-layers.md) | サービスを、ドメインを中心にした層で作る |
| [決定の記録 0013](decisions/0013-envoy-gateway.md) | 入口に Envoy Gateway を使う |
| [決定の記録 0014](decisions/0014-tools-in-container.md) | kind、kubectl、helm をコンテナの中で動かす |
| [決定の記録 0015](decisions/0015-kustomize.md) | クラスタへ載せるのに Kustomize を使う |
| [決定の記録 0016](decisions/0016-postgres-statefulset.md) | 手元のクラスタでは PostgreSQL を 1 つの Pod で動かす |
| [決定の記録 0020](decisions/0020-self-made-ui-components.md) | 画面の部品を自分で作り、外の部品集を入れない |
| [決定の記録 0021](decisions/0021-tanstack-query.md) | API から取った内容を TanStack Query で持つ |
| [決定の記録 0022](decisions/0022-openapi-typescript.md) | 画面側の型を openapi-typescript で作り、API を呼ぶ関数は手で書く |
| [決定の記録 0023](decisions/0023-client-side-login-guard.md) | ログインが要る画面を、ブラウザの中の処理で守る |
| [決定の記録 0024](decisions/0024-current-book-in-local-storage.md) | 今開いているレシピ帳を、ブラウザの localStorage に持つ |
| [決定の記録 0025](decisions/0025-stable-item-ids.md) | 材料、手順、コツに、レシピの中で変わらない識別子を付ける |
| [決定の記録 0026](decisions/0026-grams-per-unit-explicit.md) | 単位から g への換算率を、食材ごと、単位ごとに書いて持つ |
| [決定の記録 0027](decisions/0027-rounding-from-unit.md) | 分量の丸め方を、単位と食材マスタから決める |
| [決定の記録 0028](decisions/0028-trace-as-zero.md) | 成分表の「微量」を 0 として読む |
| [決定の記録 0029](decisions/0029-no-nutrition-flag.md) | 栄養の値がない食材に、印を付ける |
| [決定の記録 0030](decisions/0030-query-for-values-unknown-at-build.md) | ビルドのときに分からない値は、パスに入れずクエリで渡す |
| [決定の記録 0031](decisions/0031-invitation-token-in-fragment.md) | 招待の文字列を、URL のフラグメントで渡す |
| [決定の記録 0032](decisions/0032-header-navigation.md) | ヘッダーの入口を 2 つに絞り、設定の画面は利用者のメニューに入れる |
| [決定の記録 0035](decisions/0035-acceptance-pending-list.md) | テストのない受け入れ条件を、「まだ作らない」の一覧で管理する |
| [決定の記録 0040](decisions/0040-round-only-when-scaled.md) | 分量は、人数を変えたときだけ丸める |
| [決定の記録 0041](decisions/0041-search-term-in-query.md) | 検索の語を、URL のクエリに残す |
| [決定の記録 0042](decisions/0042-resized-photos-at-build.md) | 写真の小さい版を、画面のビルドのときに作る |
| [決定の記録 0043](decisions/0043-round-once-at-display.md) | 栄養の値は、丸める前の値で足し、表示するときに 1 回だけ丸める |
| [決定の記録 0044](decisions/0044-zero-lines-are-not-excluded.md) | 寄与が 0 と決まっている材料は、g に直せなくても計算から除かない |
| [決定の記録 0045](decisions/0045-judge-by-displayed-number.md) | 範囲や目安に収まるかどうかを、画面に出る数で判定する |
| [決定の記録 0046](decisions/0046-email-lowercase-uniqueness.md) | メールアドレスを、全体を小文字にそろえて重複を判定する |
| [決定の記録 0047](decisions/0047-email-taken-disclosure.md) | 登録済みのメールアドレスを、`EMAIL_TAKEN` で知らせる |
| [決定の記録 0048](decisions/0048-account-screen-in-stage-0.md) | アカウントの画面を、段階 0 で作る |
| [決定の記録 0049](decisions/0049-edit-as-row-diff.md) | 編集内容を、元のレシピとの行ごとの差分で持つ |
| [決定の記録 0050](decisions/0050-backend-validates-shape-only.md) | 編集内容の単位と識別子は、バックエンドで形だけを検証する |
| [決定の記録 0051](decisions/0051-no-form-library.md) | フォームのライブラリを入れず、入力の状態を自分で持つ |
| [決定の記録 0052](decisions/0052-detect-own-save-on-conflict.md) | 保存の応答が届かなかったときは、取得した内容を比べて自分の保存かを見分ける |
| [決定の記録 0053](decisions/0053-menu-whole-replace.md) | 献立の保存は、その日の全体を置き換える |
| [決定の記録 0054](decisions/0054-empty-menu-instead-of-404.md) | まだ保存されていない日の献立は、404 ではなく空の献立を返す |
| [決定の記録 0055](decisions/0055-add-dish-on-menu-page.md) | 今日でない日の献立には、献立の画面の中で料理を足す |
| [決定の記録 0056](decisions/0056-invitation-token-in-body.md) | 招待の文字列を、API の本文で渡す |
| [決定の記録 0057](decisions/0057-invitation-token-format.md) | 招待の文字列を 256 ビットの乱数にし、SHA-256 のハッシュで持つ |
| [決定の記録 0058](decisions/0058-members-need-display-names.md) | 表示名を取れないときは、メンバーの一覧を返さない |
| [決定の記録 0059](decisions/0059-accept-by-existing-member.md) | すでにメンバーの人が招待を受けても、役割を変えず、招待を使わない |
| [決定の記録 0060](decisions/0060-book-name-from-display-name.md) | 自分のレシピ帳の最初の名前に、表示名を入れる |
| [決定の記録 0061](decisions/0061-entries-for-anonymous.md) | ログインしていない人にも、献立と編集の入口を出す |
| [決定の記録 0062](decisions/0062-one-step-under-ten.md) | g と ml の分量は、換算した値が 10 未満のとき 1 刻みで出す |
| [決定の記録 0063](decisions/0063-json-log-extension.md) | JSON のログに、Quarkiverse の拡張を使う |
| [決定の記録 0064](decisions/0064-openapi-documents-by-path.md) | API の仕様を、パスの始まりで 2 つに分ける |
| [決定の記録 0065](decisions/0065-storybook-component-catalog.md) | 部品と色の見本帳に、Storybook を使う |
| [決定の記録 0066](decisions/0066-tailwind-v4-theme.md) | Tailwind CSS の版 4 を使い、仕様の値だけをテーマにする |
| [決定の記録 0067](decisions/0067-eslint-restricted-rules.md) | 頼ってよい向きとテーマにない値を、ESLint の標準の規則で確かめる |
| [決定の記録 0068](decisions/0068-storybook-nextjs-vite.md) | Storybook 11 を、Vite を使う Next.js 向けの組み込みで動かす |
| [決定の記録 0069](decisions/0069-expired-session-state.md) | 操作の 401 では、ログインの状態を「ログインしていない」にせず「期限が切れた」にする |
| [決定の記録 0070](decisions/0070-service-image-ubi-runtime.md) | サービスのイメージを、Maven の段と、Quarkus のひな型と同じ実行環境の段で作る |

仕様に迷ったときは、要件定義を正本とする。
図と要件定義が食い違っていたら、要件定義が正しい。

## 文書を足すとき

1. `docs/` の下に Markdown のファイルを作る。
2. `docs-site/mkdocs.yml` の `nav` に 1 行足す。
3. この一覧に 1 行足す。

サイトは Markdown を保存すると自動で表示を更新する。

設計の文書は `docs/design/`、決めたことの記録は `docs/decisions/` に置く。

## 書き方

文章は [日本語文章規範](https://github.com/Kaito-Nishihara/cooks/blob/main/.claude/rules/writing-style.md) に従う。
一文ごとに改行して書く。
表示のときは、改行を詰めて 1 つの段落にしている。

使える書き方の例を挙げる。

### 注記

!!! note "補足"
    本文の流れから外れる補足は、注記の枠に入れる。

!!! warning "注意"
    破ると不具合や事故につながる決まりは、注意の枠に入れる。

### 図

コードブロックの言語に `mermaid` を指定すると、図として表示する。

```mermaid
sequenceDiagram
    participant B as ブラウザ
    participant G as 入口
    participant A as auth-service
    participant K as kitchen-service
    B->>G: クッキー付きの要求
    G->>A: ログインを確かめる
    A-->>G: 署名付きトークン
    G->>K: トークン付きの要求
    K-->>B: 応答
```

### 確認の一覧

- [x] 済んだ項目
- [ ] 残っている項目

## 見るには

```bash
docker compose -f docs-site/compose.yaml up -d
```

ブラウザで <http://localhost:8000> を開く。
