# AI レビュー

アプリの変更の PR は、開発リポジトリで共有する AI レビュー（[silmo-yokohama/ai-review](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md)）でレビューする。GitHub Actions で動く Claude Code の公式の Action が、まとめ役 1 人と観点ごとの担当 5 人でレビューする。決めた理由は [決定記録 0003](../decisions/review/0003-pr-and-ai-review.md)、動かす場所を Actions に移した [0008](../decisions/review/0008-ai-review-on-github-actions.md)、きっかけを決めた [0011](../decisions/review/0011-ai-review-on-ready-and-push.md)、担当の回し方を決めた [0015](../decisions/review/0015-review-roles-always-in-parallel.md)、共通のリポジトリに移した [0017](../decisions/review/0017-shared-ai-review-repository.md) にある。

## 作り

共通の手順は、下の表の ai-review の review-prompt.md が正本。動き方、権限、使用量は ai-review の README が正本。このリポジトリに置くのは、呼び出し口、担当と OK の一覧（`.github/ai-review-rules.yml`）、このリポジトリだけの部分（`.github/ai-review.md`）、前提の資料（review-context.md）だけ。

| 部分                     | 置き場所                                                                                                     | 中身                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| 共通の手順               | [ai-review の review-prompt.md](https://github.com/silmo-yokohama/ai-review/blob/v1/prompt/review-prompt.md) | 指摘のレベル、マージ可かどうか、担当と観点、手順、出力の形                                    |
| 呼び出し口               | [ai-review.yml](../../.github/workflows/ai-review.yml)                                                       | きっかけ、`app-change` ラベル、検査のコマンドに使う道具                                       |
| 担当と OK の一覧         | [ai-review-rules.yml](../../.github/ai-review-rules.yml)                                                     | 担当を回すときと、ファイルの場所や部品の版で決まる OK が要る変更。AI レビューが機械で判定する |
| このリポジトリだけの部分 | [.github/ai-review.md](../../.github/ai-review.md)                                                           | 先に読む文書、このリポジトリだけの観点、検査のコマンド                                        |
| 前提の資料               | [review-context.md](review-context.md)                                                                       | 技術と版、使う人、安全の前提                                                                  |

- 共通の仕組みは `@v1` の版で呼ぶ。ai-review の変更は、マージしてタグが進むと、このリポジトリのレビューにもそのまま効く
- レビューは、`app-change` ラベルが付いた下書きでない PR で動く（[PR の流れ](workflow.md#pr-の流れ)）。作業中は下書きにしておき、レビューしてほしいときに下書きを外す
- 指摘への応え方と、手で流す再レビューのやり方は、共通の [指摘を受けたとき](https://github.com/silmo-yokohama/ai-review/blob/v1/docs/handling-findings.md) にある
- Dependabot が自分で push したときはレビューが動かない。マージの前に `app-change` ラベルを外して付け直す

## トークンの置き場所

トークンは AWS のパラメータストアに 1 つだけ置き、すべてのリポジトリで同じものを使う。仕組みは [ai-review の README のトークンと AWS の役割](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#トークンと-aws-の役割) にある。

このリポジトリは、infra の役割の条件に main が載っているので、手で流す再レビューも使える。このリポジトリに `id-token: write` を持つワークフローを足すときは、PR で動く実行も main で動く実行も、トークンを読めるようになることを確かめる。今の infra の条件（`sub` でイベントやブランチを見る形）では、レビュー以外のワークフローと区別できないため。区別する形にするかは infra 側で決める。

## 権限

共通の権限は [ai-review の README の権限](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#権限) にある。このリポジトリだけのこと:

- 検査のコマンドとして `npm ci --ignore-scripts` と `npm run test:coverage` を使ってよい道具に足している。`npm ci` はインストールスクリプトを動かさないこの形だけを完全一致で許す。`npm run test:coverage` は前方一致で、後ろに引数を足せる
- `npm run test:coverage` は PR のコードを動かすので、PR のコードからは、このジョブの GitHub のトークン（PR に書き込める）、Claude のトークン、AWS の一時的な鍵（1 時間で切れ、トークンのパラメータを読むことしかできない）が見える。PR を出すのは SilMo さんと作業する AI と Dependabot だけなので、これを受け入れている
- 同じ理由で、PR のコードは、このジョブのトークンで AI レビューと同じ名前（`github-actions[bot]`）のレビューを書ける。ai-review の道具は書いた人の名前で AI レビューを見分けるので、その前提を満たしていない。これを受け入れるか、テストを AI レビューから外すかは、issue #48 で SilMo さんが決める。決まるまでの扱いは [作業する AI の決まり](ai-conduct.md#pr-を出す指摘に返信するマージするとき) にある
- PR の中で呼び出し口を書き換えると、その PR のレビューは書き換えた設定（`uses:` の参照先、`extra-allowed-tools`）で動く。これも同じ理由で受け入れている
- PR を書いた人に書き込みの権限がないとき（Dependabot など）、Action は `npm` を止める。そのときのテストは CI の結果で見る

## 最初に一度だけする設定

SilMo さんが行う。トークンを AWS に置くこと、Actions の予算を決めること、ai-review をほかのリポジトリから使えるようにすることは、[ai-review の README の最初に一度だけする設定](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#最初に一度だけする設定) と、infra の手順書（`docs/runbooks/claude-code-oauth-token.md`）にある。このリポジトリでは `app-change` ラベルを作るだけ（[運用の手順の設定](../operations/runbook.md#最初に一度だけする設定)）。
