# AI レビュー

アプリの変更の PR は、Claude Code の Routines（GitHub のイベントで動くクラウドの実行）がレビューする。決めた理由は [決定記録 0003](../decisions/0003-pr-and-ai-review.md) にある。

## 作り

レビューの手順は、どのリポジトリでも使い回せる共通の部分と、このリポジトリだけの部分に分けている。

| 部分                     | 置き場所                                                        | 中身                                                                   |
| ------------------------ | --------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 共通の手順               | Routine の指示の欄。正本は [review-prompt.md](review-prompt.md) | 指摘のレベル、マージ可かどうか、担当と観点、手順、出力の形             |
| このリポジトリだけの部分 | [.github/ai-review.md](../../.github/ai-review.md)              | 先に読む文書、担当を回すとき、このリポジトリだけの観点、検査のコマンド |
| 前提の資料               | [review-context.md](review-context.md)                          | 技術と版、使う人、安全の前提                                           |

- 共通の手順を変えるときは、まず PR で [review-prompt.md](review-prompt.md) を直し、マージしたあとで、その中身を Routine の指示の欄に貼り直す。指示の欄は画面で書き換えるだけで履歴が残らないので、履歴はこのファイルで持つ
- 指摘のレベルとマージの決まりは [review-prompt.md の指摘のレベル](review-prompt.md#指摘のレベル) と [マージ可かどうか](review-prompt.md#マージ可かどうか) にある
- AI のレビューは、本文が `## レビュー結果` で始まることで見分ける。GitHub の上では、レビューは SilMo さんのアカウントから出たように見える

## Routine の設定

SilMo さんが一度だけ行う。Claude の GitHub アプリは、すべてのリポジトリに入れてある。

1. [claude.ai/code/routines](https://claude.ai/code/routines) で「New task」を押す
2. **名前:** PR レビュー
3. **指示:** [review-prompt.md](review-prompt.md) の中身を、全部そのまま貼る
4. **Repository:** silmo-yokohama/recipe-book
5. **Trigger:** 「GitHub event」で recipe-book の Pull request を選ぶ
   - 動作は opened、synchronize、labeled、ready_for_review。1 つのトリガーで 1 つしか選べなければ、「+」で 4 つ足す
   - 絞り込みは「Labels に `app-change` を含む」と「Is draft が false」
6. **Cloud environment:** Default のまま（パッケージの取り込みができる）
7. **モデル:** 選べるうちでいちばん強いもの。Effort は高め
8. **Connectors:** Advanced settings の Connectors タブで、すべて外す

ほかのリポジトリで使うときは、Routine の Repository にそのリポジトリを足し、同じ形のトリガーを足して、そのリポジトリに `.github/ai-review.md` を置く。

## 使用量

- Routines の実行は、SilMo さんのサブスクの使用量から引かれる。担当を並べて回すと、その分だけ多く使う。使用量の上乗せ（usage credits）をオンにしていなければ、上限に当たっても止まるだけで請求はない
- GitHub のイベントには 1 時間ごとの上限があり、超えたイベントは捨てられる
