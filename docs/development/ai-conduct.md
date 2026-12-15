# 作業する AI の決まり（recipe-book）

作業する AI の役割と決定権は共通の [役割と決定権](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/roles.md) にある。ここには、このリポジトリだけのことを書く。

## 作り始める前

- 共通の [作業する AI](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/roles.md#作業する-ai) のとおり。OK が要る変更かどうかは [OK が要る変更の当てはめ](workflow.md#ok-が要る変更の当てはめ) で見る
- kitchen-log のコードは参考にとどめ、写さない（[決定記録 0006](../decisions/tech/0006-kitchen-log-is-reference-only.md)）

## SilMo さんに OK を頼むとき

共通の [OK の頼み方](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/approval.md#ok-の頼み方) のとおり。

## AI レビューの指摘を受けたとき

共通の [指摘を受けたとき](https://github.com/silmo-yokohama/ai-review/blob/v1/docs/handling-findings.md) のとおり。

## PR を出す、指摘に返信する、マージするとき

共通の [作業する AI の道具](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#作業する-ai-の道具)（PR を出す、指摘に返信して畳む、提案を issue に回す、PR の状態を見る、条件を確かめてマージする）を使う。手順を文書から毎回組み立てない。

- `merge-pr.mjs` の `--ok` に渡すのは、SilMo さんから受けた OK の言葉だけ。OK が要るかどうかは [マージの条件](workflow.md#マージの条件) で見る
- 道具は、書き込みの権限で PR のコードを動かすワークフローがないことを前提に、AI レビューを見分ける。このリポジトリでは、[CI](../../.github/workflows/ci.yml) は読むだけの権限で動くが、AI レビューは `npm run test:coverage` で PR のコードを書き込みの権限のまま動かすので、前提を満たしていない（[権限](review.md#権限)）。どうするかは issue #48 で SilMo さんが決める。決まるまでは、マージの前に、先頭のコミットへの AI レビュー（本文が「## レビュー結果」で始まるもの）の数が、そのコミットで動いた AI レビューの回数（push での 1 回と、手で流した回数）より多くないかを確かめる。多ければ偽のレビューが混ざったおそれがあるので、マージせずに SilMo さんに伝える
