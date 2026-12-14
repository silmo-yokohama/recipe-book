# 品質の決まり

## 自動の検査

PR を出すたびに、GitHub Actions の [ci.yml](../../.github/workflows/ci.yml) が `npm run check` で次を回す。全部が合格しないとマージしない。検査の並びは [package.json](../../package.json) の `check` が正本で、CI はそれを呼ぶだけにしている。

| 検査           | コマンド                | 確かめること                                                                                                        |
| -------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| フォーマット   | `npm run format:check`  | Prettier の書式にそろっているか。直すときは `npm run format`                                                        |
| Lint           | `npm run lint`          | ESLint（Next.js の推奨設定）の決まりを守っているか                                                                  |
| 型             | `npm run typecheck`     | TypeScript の型が合っているか                                                                                       |
| 単体テスト     | `npm run test:coverage` | Vitest のテストが通るか。カバレッジ（テストが通った行の割合）を出す                                                 |
| 文書のつながり | `npm run check:docs`    | 文書のリンクと、コードの `仕様:` の行が指す先が実在するか。決定記録の置き場所、フロントマター、一覧がそろっているか |
| 組み立て       | `npm run build`         | 画面を組み立てられるか                                                                                              |
| 秘密の鍵       | （CI だけ）             | gitleaks で、鍵やトークンがコミットに混ざっていないか。決まりは [.gitleaks.toml](../../.gitleaks.toml)              |

手元でも `npm run check` で、秘密の鍵の検査以外を CI と同じ並びで回せる。

## テスト

- 決まりの層（`src/domain/`）と読み出しの層（`src/data/`）の関数には、必ず単体テストを付ける（[層の分け方](../specs/architecture.md#層の分け方)）
- テストのファイルは、対象のファイルの隣に置く。`src/` は `*.test.ts`、`scripts/` は `*.test.mjs` にする。この名前でないと Vitest が拾わない（[vitest.config.mts](../../vitest.config.mts)）
- バグを直すときは、先にそのバグを再現するテストを足してから直す
- カバレッジは CI の記録と AI レビューのテストの担当が見る。下限の数字は、決まりの層ができたら決める（[roadmap.md](../roadmap.md#未決のこと)）
- 手元で速く回すときは `npm test`（カバレッジなし）
- E2E テストを入れるかは未決（[roadmap.md](../roadmap.md#未決のこと)）

## 書き方

- TypeScript は strict で書き、`any` を使わない
- Lint の決まりを止めるときは、その行に理由をコメントで書く
- 同じ値や決まりを 2 か所に書かない。置き場所は [コードの作り](../specs/architecture.md#同じことを-2-か所に書かない) に従う
- 名前（変数、関数、ファイル）は英語、コメントと文書は日本語で書く
- コメントには、コードを読めばわかることではなく、なぜそうしたかを書く
- `src/` のファイルの先頭に、拠り所の仕様書を `// 仕様: docs/specs/….md#節` で書く（[文書の地図](../README.md#コードと文書の行き来)）

## 部品（npm パッケージ）を足すとき

- 本当に要るかを先に考え、足す理由を PR に書く
- 画面で動く部品を足すときは、決定記録を書く
- 版は固定する（`.npmrc` の `save-exact`）。更新は Dependabot の PR で行う
- GitHub Actions の部品は、GitHub 公式（`actions/`）ならタグでよい。それ以外の作者のものは、タグを付け替えられても中身が変わらないよう、コミットの SHA で固定し、版を注記する。例外は、同じ持ち主の silmo-yokohama/ai-review の再利用ワークフローで、[決定記録 0017](../decisions/review/0017-shared-ai-review-repository.md) のとおり大きい版のタグで呼ぶ

## 秘密と個人情報

- 書き込みの鍵、API の鍵、トークンをリポジトリに置かない。公開用の鍵だけは [コードの作り](../specs/architecture.md#supabase-とのつなぎ方) の決まりで置いてよい。gitleaks には [.gitleaks.toml](../../.gitleaks.toml) でその鍵の値だけを見逃させる
- 家族の好みや体のことなど、個人的なことを画面とリポジトリに書かない

## レビュー

AI レビューの作りと設定は [review.md](review.md)、担当、観点、指摘のレベル、合否の付け方は [ai-review の共通の手順](https://github.com/silmo-yokohama/ai-review/blob/v1/prompt/review-prompt.md)、レビューの前に読む資料は [review-context.md](review-context.md) にある。
