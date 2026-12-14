# recipe-book：AI が最初に読む案内

自分用のレシピ帳のウェブアプリ。レシピは Claude Duet との会話で Supabase に登録し、Next.js の画面（Vercel）で見る。

このファイルは道案内だけを書く。中身はリンク先が正本で、ここには写さない。

## 作業の前に読むもの

| 知りたいこと                                             | 正本                                                                                                    |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 何を作っているか、全体の構成                             | [docs/specs/overview.md](docs/specs/overview.md)                                                        |
| 画面                                                     | [docs/specs/screens.md](docs/specs/screens.md)                                                          |
| データ（Supabase のテーブル、材料と手順の形）            | [docs/specs/data.md](docs/specs/data.md)                                                                |
| コードの作り（層の分け方、Supabase の読み方）            | [docs/specs/architecture.md](docs/specs/architecture.md)                                                |
| 環境とサービス、鍵の置き場所、運用の手順                 | [docs/operations/](docs/operations/environments.md)                                                     |
| 作る順番と未決のこと                                     | [docs/roadmap.md](docs/roadmap.md)                                                                      |
| 変更の進め方（PR、レビュー、マージ、DB の変更）          | [docs/development/workflow.md](docs/development/workflow.md)                                            |
| 品質の決まり（検査、テスト、書き方）                     | [docs/development/quality.md](docs/development/quality.md)                                              |
| 作業する AI の所作（作る前、レビューの指摘を受けたとき） | [docs/development/ai-conduct.md](docs/development/ai-conduct.md)                                        |
| AI レビューの作りと設定                                  | [docs/development/review.md](docs/development/review.md)                                                |
| AI レビューの共通の手順                                  | [silmo-yokohama/ai-review](https://github.com/silmo-yokohama/ai-review/blob/v1/prompt/review-prompt.md) |
| このリポジトリだけのレビューの観点                       | [.github/ai-review.md](.github/ai-review.md)                                                            |
| AI レビューの前提（技術、版、使う人、制約）              | [docs/development/review-context.md](docs/development/review-context.md)                                |
| なぜそう決めたか                                         | [docs/decisions/](docs/decisions/README.md)                                                             |

文書の一覧と置き方の決まりは [docs/README.md](docs/README.md) にある。

## いつでも守ること

- main に直接 push しない。アプリの変更はすべて PR を通す（[進め方](docs/development/workflow.md)）
- 仕様書には現行の仕様だけを書く。コードと仕様書がずれる変更は、同じ PR で両方を直す
- [書く基準](docs/decisions/README.md#書く基準) に当たる決定は、背景と比べた案を決定記録に残す
- 契約中のサブスクの料金以外でお金がかかるものは使わない
- 書き込みの鍵（Supabase の secret key など）をリポジトリと画面に置かない
- 個人的なこと（家族の好みや体のことなど）を、画面とリポジトリに書かない

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
