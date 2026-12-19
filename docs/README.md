# 文書の地図

このリポジトリの文書は、ここに並べたものが正本。置き場所の意味と書き方の決まりは、共通の [文書の置き方（DOC-01〜DOC-03）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-01) にある。

ほかの開発リポジトリを始めるときは、この置き方をそのまま写さず、共通の [新しいプロジェクトのひな形](https://github.com/silmo-yokohama/ai-review/blob/v1/templates/project/README.md) から始める。このリポジトリは、そのひな形を埋めた例として読む。

## 一覧

| 置き場所                              | このリポジトリでの中身                                                    |
| ------------------------------------- | ------------------------------------------------------------------------- |
| [specs/](specs/)                      | 目的と全体の構成、画面、データ、コードの作り                              |
| [roadmap.md](roadmap.md)              | 作る順番、確かめること、未決のこと                                        |
| [development/](development/)          | 変更の進め方、品質の決まり、作業する AI の決まり、AI レビューの設定と前提 |
| [operations/](operations/)            | 環境とサービス、鍵の置き場所、運用の手順                                  |
| [decisions/](decisions/README.md)     | 決定記録。仕様、技術、運用、開発の進め方、AI レビューの分野に分ける       |
| [archive/](archive/README.md)         | 作り直す前の設計案など、今の仕様ではない当時の記録                        |
| [../supabase/](../supabase/README.md) | データベースの migration と ER 図。migration は足すだけで、書き換えない   |

## 仕様書の決まり

共通の [仕様書の決まり（DOC-04〜DOC-07）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-04) のとおり。

## コードと文書の行き来

共通の [コードと文書の行き来（DOC-08、DOC-09）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-08) のとおり。コードのファイルの先頭には、`// 仕様: docs/specs/data.md#材料と手順の形` のように書く。このリポジトリの検査の作りは次のとおり。

- `npm run check:docs` が、文書の中のリンクと、コードの `仕様:` の行が指す先が実在するかを確かめる。PR ごとに自動で回る。見るファイルは git と同じで、`.gitignore` にあるものは見ない。`docs/archive/` も見ない。あわせて、決定記録が [決定記録の決まり](decisions/README.md#決まり) のとおりかも確かめる
- 検査が見るリンクは、インラインの形（題付きと `<>` で囲んだ先を含む）と参照の形の定義。脚注の定義（`[^1]:`）はリンクとして数えない。`/` で始まるリンクはリポジトリの根から解く。道筋に括弧を含むリンクは使わない

## 用語

文書では技術用語を日本語に言い換えている。英語の名前やコマンドで探すときは、この表を使う。

| 文書での言い方 | 英語の名前、コマンド                                   | 意味                                                                                                                                 |
| -------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| 部品           | npm package、dependency                                | npm で入れるもの。「見た目の部品」は別の意味（下の表の UI component）                                                                |
| 部品の取り込み | install（`npm ci`）                                    | 部品をインストールすること。レシピの「取り込み」（外のレシピを元にする）とは別                                                       |
| 版上げ         | version update、bump                                   | 部品の版を上げること。「大きい版上げ」は major update                                                                                |
| 組み立て       | build（`npm run build`）                               | Next.js でアプリを作ること                                                                                                           |
| 書き出し       | static generation（SSG、`generateStaticParams`）       | 組み立てのときにページを作っておくこと                                                                                               |
| 検査           | check（`npm run check`、CI の `check`）                | 書式、Lint、型、テスト、文書のつながり、組み立て                                                                                     |
| 書式           | formatting（Prettier）                                 |                                                                                                                                      |
| 型             | type（TypeScript、`tsc`）                              |                                                                                                                                      |
| 文書のつながり | link check（`npm run check:docs`）                     | 文書のリンクとコードの `仕様:` の行が実在する先を指しているか。決定記録の形もあわせて確かめる                                        |
| 秘密           | secret（gitleaks）                                     | 鍵やトークンなど、外に出してはいけないもの                                                                                           |
| 公開用の鍵     | publishable key（Supabase）                            | 画面に置いてよい種類の鍵                                                                                                             |
| 書き込みの鍵   | secret key、service role key（Supabase）               | リポジトリと画面に置かない鍵                                                                                                         |
| コネクタ       | connector（MCP）                                       | Claude が Supabase や GitHub を使う道具                                                                                              |
| 決まりの層     | domain layer（`src/domain/`）                          | [コードの作り](specs/architecture.md#層の分け方) の層                                                                                |
| 読み出しの層   | data layer（`src/data/`）                              | 同上                                                                                                                                 |
| 見た目の部品   | UI component（`src/components/`）                      | 同上                                                                                                                                 |
| 画面           | page、route（`src/app/`）                              | 同上                                                                                                                                 |
| 本番           | production                                             |                                                                                                                                      |
| プレビュー     | preview deployment（Vercel）                           | main 以外のブランチへの push ごとに Vercel が作る確かめ用の公開先（[環境とサービス](operations/environments.md#使っているサービス)） |
| 下書き         | draft PR                                               | AI レビューが動かない PR                                                                                                             |
| 仕様書         | spec（`docs/specs/`）                                  | 今の仕様だけを書く文書                                                                                                               |
| 決定記録       | ADR（Architecture Decision Record、`docs/decisions/`） | 決めたことと理由の記録                                                                                                               |
| 正本           | source of truth                                        | 同じことが何か所かにあるとき、元になる 1 か所                                                                                        |
| ひな形         | template                                               |                                                                                                                                      |
| 当てはめ       | per-repository mapping                                 | 共通の決まり（dev-guideline）が、このリポジトリのどのファイルや部品に当たるか                                                        |
