# recipe-book：AI が最初に読む案内

自分用のレシピ帳のウェブアプリ。レシピは Claude Duet との会話で Supabase に登録し、Next.js の画面（Vercel）で見る。

このファイルは道案内だけを書く。中身はリンク先が正本で、ここには写さない。

## 共通の決まり

SilMo さんの開発リポジトリで共通の決まりは、非公開のリポジトリ [silmo-yokohama/ai-review の rules/](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/README.md) にある。作業の前に読む。このリポジトリの決まりと共通の決まりの関係は、共通の [各リポジトリとの関係](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/README.md#各リポジトリとの関係) のとおり。共通の決まりを読めないときは、作業を始めずに SilMo さんに伝える。

```bash
gh api "repos/silmo-yokohama/ai-review/contents/rules/README.md?ref=v1" -H "Accept: application/vnd.github.raw"
```

## 作業の前に読むもの

| 知りたいこと                                             | 正本                                                                                                        |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 役割と決定権                                             | [共通: roles.md](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/roles.md)                        |
| SilMo さんの OK が要る範囲と頼み方                       | [共通: approval.md](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/approval.md)                  |
| PR、コミット、マージの流れ                               | [共通: workflow.md](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/workflow.md)                  |
| 文書と決定記録の決まり                                   | [共通: docs.md](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/docs.md)                          |
| 安全とお金                                               | [共通: safety.md](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/safety.md)                      |
| 品質の共通の決まり                                       | [共通: quality.md](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/quality.md)                    |
| AI レビューの指摘を受けたとき                            | [共通: handling-findings.md](https://github.com/silmo-yokohama/ai-review/blob/v1/docs/handling-findings.md) |
| 何を作っているか、全体の構成                             | [docs/specs/overview.md](docs/specs/overview.md)                                                            |
| 画面                                                     | [docs/specs/screens.md](docs/specs/screens.md)                                                              |
| データ（Supabase のテーブル、材料と手順の形）            | [docs/specs/data.md](docs/specs/data.md)                                                                    |
| コードの作り（層の分け方、Supabase の読み方）            | [docs/specs/architecture.md](docs/specs/architecture.md)                                                    |
| 環境とサービス、鍵の置き場所、運用の手順                 | [docs/operations/](docs/operations/environments.md)                                                         |
| 作る順番と未決のこと                                     | [docs/roadmap.md](docs/roadmap.md)                                                                          |
| このリポジトリの進め方（入口、OK の当てはめ、DB の変更） | [docs/development/workflow.md](docs/development/workflow.md)                                                |
| このリポジトリの品質の決まり（検査、テスト、書き方）     | [docs/development/quality.md](docs/development/quality.md)                                                  |
| このリポジトリで作業する AI の決まり                     | [docs/development/ai-conduct.md](docs/development/ai-conduct.md)                                            |
| AI レビューの作りと設定                                  | [docs/development/review.md](docs/development/review.md)                                                    |
| このリポジトリだけのレビューの観点                       | [.github/ai-review.md](.github/ai-review.md)                                                                |
| AI レビューの前提（技術、版、使う人、制約）              | [docs/development/review-context.md](docs/development/review-context.md)                                    |
| OK が要るファイルと部品、回す担当                        | [.github/ai-review-rules.yml](.github/ai-review-rules.yml)                                                  |
| なぜそう決めたか                                         | [docs/decisions/](docs/decisions/README.md)                                                                 |

文書の一覧は [docs/README.md](docs/README.md) にある。

## いつでも守ること

共通の決まりのうち、特に [変更の進め方](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/workflow.md)、[仕様書の決まり](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/docs.md#仕様書の決まり)、[安全とお金](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/safety.md) を守る。このリポジトリだけのものは次のとおり。

- レシピのデータは Claude Duet の会話から Supabase に書き、migration や PR で入れない（[変更の入口](docs/development/workflow.md#変更の入口)）
- kitchen-log のコードは参考にとどめ、写さない（[作業する AI の決まり](docs/development/ai-conduct.md)）

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
