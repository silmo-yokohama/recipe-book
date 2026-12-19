# 作業する AI の決まり（recipe-book）

作業する AI の役割と決定権は共通の [役割と決定権（ROLE）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/roles.md) にある。ここには、このリポジトリだけのことを書く。

## 作り始める前

- 共通の [作業する AI（ROLE-03〜ROLE-07）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/roles.md#role-03) のとおり。OK が要る変更かどうかは [OK が要る変更の当てはめ](workflow.md#ok-が要る変更の当てはめ) で見る
- kitchen-log のコードは参考にとどめ、写さない（[決定記録 0006](../decisions/tech/0006-kitchen-log-is-reference-only.md)）

## SilMo さんに OK を頼むとき

共通の [OK の頼み方（APV-14）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#apv-14) のとおり。

## SilMo さんの言葉を書くとき

決定記録、仕様書、PR の本文、コミット、issue などに残すときは、SilMo さんの言葉を原文のまま載せず、何を望んだかのニュアンスだけを書く。SilMo さんはスマホから手早く打っていて、言い回しは残すためのものではないため。

- 例: 「ここもっと見やすくして欲しい」と言われたら、そのまま写さず、「詳細の画面を見やすくしたいと頼まれた」と書く
- チャットで返事をするときに、話の流れで短く引くのはよい

## AI レビューの指摘を受けたとき

共通の [指摘を受けたとき](https://github.com/silmo-yokohama/ai-review/blob/v1/docs/handling-findings.md) のとおり。

## PR を出す、指摘に返信する、マージするとき

共通の [作業する AI の道具](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md#作業する-ai-の道具)（PR を出す、指摘に返信して畳む、提案を issue に回す、PR の状態を見る、条件を確かめてマージする）を使う。手順を文書から毎回組み立てない。

- `merge-pr.mjs` の `--ok` に渡すのは、SilMo さんの OK がある場所だけ。マージする PR の番号、日付、OK のメッセージの番号（`cmsg_` で始まる）を書く（例: `--ok "#69 のマージ: 2026-12-16 タスクのスレッドの cmsg_01abc"`）。言葉はそのまま写さず、AI の言い換えも書かない。メッセージの番号から、会話の中の OK を誰でも確かめられる（[SilMo さんの言葉を書くとき](#silmo-さんの言葉を書くとき)）。OK が要るかどうかは [マージの条件](workflow.md#マージの条件) で見る
- 道具は、書き込みの権限で PR のコードを動かすワークフローがないことを前提に、AI レビューを見分ける。このリポジトリでは、[CI](../../.github/workflows/ci.yml) は読むだけの権限で動くが、AI レビューは `npm run test:coverage` で PR のコードを書き込みの権限のまま動かすので、前提を満たしていない。SilMo さんがこれを受け入れている（[権限](review.md#権限)）
