# 作業する AI の決まり

このリポジトリでコードや文書を書く AI が守る所作。どのモデルが担当しても同じように動けるように、SilMo さんと決めたことをここに書きためる。

変更の進め方そのものは [変更の進め方](workflow.md)、品質の決まりは [品質の決まり](quality.md) が正本。ここには、それを使って作業する AI がどう動くかだけを書く。

## 作り始める前

- 保守性を第一にし、DRY の原則を守る。技術的負債が残らない設計を考えてから書き始める
- 作る前に、何をどう作るかのメモを SilMo さんに見せ、OK をもらう
- kitchen-log のコードは参考にとどめ、写さない（[決定記録 0006](../decisions/0006-kitchen-log-is-reference-only.md)）

## AI レビューの指摘を受けたとき

開発リポジトリで共有する決まり [ai-review の指摘を受けたとき](https://github.com/silmo-yokohama/ai-review/blob/v1/docs/handling-findings.md) に従う。コミットメッセージの書き方は [コミット](workflow.md#コミット) に、警告を直さずに残すときの書き方とマージの条件は [PR の流れ](workflow.md#pr-の流れ) にある。

決めた理由は [決定記録 0007](../decisions/0007-how-ai-handles-review-findings.md) と [0016](../decisions/0016-commit-bodies-and-finding-replies.md) にあり、共通のリポジトリに移した理由は [0017](../decisions/0017-shared-ai-review-repository.md) にある。
