# 品質の決まり（recipe-book）

このリポジトリだけの品質の決まり。共通の部分は [品質の決まり（QA）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/quality.md) に従う。

## 自動の検査

PR を出すたびに、GitHub Actions の [ci.yml](../../.github/workflows/ci.yml) が `npm run check` と秘密の鍵の検査を回し、PR の題だけは別のワークフローが見る。`npm run check` の並びは [package.json](../../package.json) の `check` が正本。

| 検査           | コマンド                | 確かめること                                                                                                                                                              |
| -------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| フォーマット   | `npm run format:check`  | Prettier の書式にそろっているか。直すときは `npm run format`                                                                                                              |
| Lint           | `npm run lint`          | ESLint（Next.js の推奨設定）の決まりを守っているか                                                                                                                        |
| 型             | `npm run typecheck`     | TypeScript の型が合っているか                                                                                                                                             |
| 単体テスト     | `npm run test:coverage` | Vitest のテストが通るか。カバレッジ（テストが通った行の割合）を出す                                                                                                       |
| 文書のつながり | `npm run check:docs`    | 文書のリンクと、コードの `仕様:` の行が指す先が実在するか。決定記録が [決定記録の決まり](../decisions/README.md#決まり) のとおりか                                        |
| 文章           | `npm run lint:text`     | PR で変えた文書が読みやすいか（textlint）                                                                                                                                 |
| 組み立て       | `npm run build`         | 画面を組み立てられるか                                                                                                                                                    |
| PR の題と版    | （CI だけ）             | PR の題が「種類: 変えたこと」の形か。[version.yml](../../.github/workflows/version.yml) が、main へ出す PR で見る（[版とリリースノート](workflow.md#版とリリースノート)） |
| 秘密の鍵       | （CI だけ）             | gitleaks で、PR や main に増えたコミットの全部に、鍵やトークンが混ざっていないか。決まりは [.gitleaks.toml](../../.gitleaks.toml)                                         |

手元では `npm run check` で、「CI だけ」の 2 つのほかを、CI と同じ並びで回せる。

文章の検査は、共通の [DOC-23](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-23) のもの。道具と決まりは部品として入れた dev-guideline のものを使い、ここには写さない。比べる元は [package.json](../../package.json) の `lint:text` にある。

## テスト

- 決まりの層（`src/domain/`）と読み出しの層（`src/data/`）の関数には、必ず単体テストを付ける（[層の分け方](../specs/architecture.md#層の分け方)）
- テストのファイルは、対象のファイルの隣に置く。`src/` と `supabase/functions/` は `*.test.ts`、`scripts/` は `*.test.mjs` にする。この名前でないと Vitest が拾わない（[vitest.config.mts](../../vitest.config.mts)）
- カバレッジの下限の数字は、決まりの層ができたら決める（[roadmap.md](../roadmap.md#未決のこと)）
- 手元で速く回すときは `npm test`（カバレッジなし）
- E2E テストを入れるかは未決（[roadmap.md](../roadmap.md#未決のこと)）

## 止めている検査の決まり

| 決まり                 | 止めている場所                                          | 理由                                                                              |
| ---------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 文章の検査（textlint） | [.textlintignore](../../.textlintignore) の `AGENTS.md` | `next dev` が英語の決まった文を書き足し、消しても戻す。日本語の決まりでは直せない |

## 書き方

- TypeScript は strict で書く
- 同じ値や決まりの置き場所は [コードの作り](../specs/architecture.md#同じことを-2-か所に書かない) に従う
- `src/` のファイルの先頭に、拠り所の仕様書を `// 仕様: docs/specs/….md#節` で書く（[文書の地図](../README.md#コードと文書の行き来)）

## 部品（npm パッケージ）を足すとき

共通の [部品を足すとき（QA-11）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/quality.md#qa-11) と [部品の取り込み（DEP）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/supply-chain.md) のとおり。このリポジトリでは、版を `.npmrc` の `save-exact` で固定し、更新は Dependabot の PR で行う。dev-guideline だけは例外（[部品の更新](workflow.md#部品の更新)）。CI と AI レビューの環境は、どちらも `npm ci --ignore-scripts` で部品を取り込む。インストールスクリプトを動かさないと使えない部品は、今はない（[決定記録 0023](../decisions/process/0023-follow-shared-development-rules.md)）。

## 秘密と個人情報

共通の [秘密と個人的なこと（SEC）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/secrets.md) のとおり。このリポジトリで置いてよい鍵は、[Supabase とのつなぎ方](../specs/architecture.md#supabase-とのつなぎ方) に書いたものだけ。gitleaks には [.gitleaks.toml](../../.gitleaks.toml) でその値だけを見逃させる。SilMo さんが OK を出している（[決定記録 0023](../decisions/process/0023-follow-shared-development-rules.md)）。

## レビュー

AI レビューの作りと設定は [review.md](review.md)、レビューの前に読む資料は [review-context.md](review-context.md) にある。
