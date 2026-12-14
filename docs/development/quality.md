# 品質の決まり（recipe-book）

このリポジトリだけの品質の決まり。共通の部分は [品質の決まり](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/quality.md) に従う。

## 自動の検査

PR を出すたびに、GitHub Actions の [ci.yml](../../.github/workflows/ci.yml) が `npm run check` で次を回す。検査の並びは [package.json](../../package.json) の `check` が正本。

| 検査           | コマンド                | 確かめること                                                                                                                                             |
| -------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| フォーマット   | `npm run format:check`  | Prettier の書式にそろっているか。直すときは `npm run format`                                                                                             |
| Lint           | `npm run lint`          | ESLint（Next.js の推奨設定）の決まりを守っているか                                                                                                       |
| 型             | `npm run typecheck`     | TypeScript の型が合っているか                                                                                                                            |
| 単体テスト     | `npm run test:coverage` | Vitest のテストが通るか。カバレッジ（テストが通った行の割合）を出す                                                                                      |
| 文書のつながり | `npm run check:docs`    | 文書のリンクと、コードの `仕様:` の行が指す先が実在するか。決定記録の置き場所、先頭、番号、`状態` と `変えた記録` の両側のつながり、一覧がそろっているか |
| 組み立て       | `npm run build`         | 画面を組み立てられるか                                                                                                                                   |
| 秘密の鍵       | （CI だけ）             | gitleaks で、鍵やトークンがコミットに混ざっていないか。決まりは [.gitleaks.toml](../../.gitleaks.toml)                                                   |

手元では `npm run check` で、秘密の鍵の検査以外を CI と同じ並びで回せる。

## テスト

- 決まりの層（`src/domain/`）と読み出しの層（`src/data/`）の関数には、必ず単体テストを付ける（[層の分け方](../specs/architecture.md#層の分け方)）
- テストのファイルは、対象のファイルの隣に置く。`src/` は `*.test.ts`、`scripts/` は `*.test.mjs` にする。この名前でないと Vitest が拾わない（[vitest.config.mts](../../vitest.config.mts)）
- カバレッジの下限の数字は、決まりの層ができたら決める（[roadmap.md](../roadmap.md#未決のこと)）
- 手元で速く回すときは `npm test`（カバレッジなし）
- E2E テストを入れるかは未決（[roadmap.md](../roadmap.md#未決のこと)）

## 止めている検査の決まり

なし

## 書き方

- TypeScript は strict で書く
- 同じ値や決まりの置き場所は [コードの作り](../specs/architecture.md#同じことを-2-か所に書かない) に従う
- `src/` のファイルの先頭に、拠り所の仕様書を `// 仕様: docs/specs/….md#節` で書く（[文書の地図](../README.md#コードと文書の行き来)）

## 部品（npm パッケージ）を足すとき

共通の [部品を足すとき](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/quality.md#部品を足すとき) と [部品の取り込み](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/safety.md#部品の取り込み) のとおり。このリポジトリでは、版を `.npmrc` の `save-exact` で固定し、更新は Dependabot の PR で行う。CI と AI レビューの環境は、どちらも `npm ci --ignore-scripts` で部品を取り込む。インストールスクリプトを動かさないと使えない部品は、今はない（[決定記録 0023](../decisions/process/0023-follow-shared-development-rules.md)）。

## 秘密と個人情報

共通の [安全とお金](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/safety.md) のとおり。このリポジトリで置いてよい公開用の鍵は、Supabase の公開用の鍵（publishable key）だけ。置き場所は [Supabase とのつなぎ方](../specs/architecture.md#supabase-とのつなぎ方) にあり、gitleaks には [.gitleaks.toml](../../.gitleaks.toml) でその値だけを見逃させる。SilMo さんが OK を出している（[決定記録 0023](../decisions/process/0023-follow-shared-development-rules.md)）。

## レビュー

AI レビューの作りと設定は [review.md](review.md)、レビューの前に読む資料は [review-context.md](review-context.md) にある。
