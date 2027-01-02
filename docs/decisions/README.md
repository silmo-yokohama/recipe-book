# 決定記録

なぜそう決めたかを、1 つの決定につき 1 つのファイルで残す。書く基準、置き方、書き方などの決まりは、共通の [決定記録（DOC-10〜DOC-14）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-10) にある。

共通の決まりの決定は [dev-guideline の決定記録](https://github.com/silmo-yokohama/dev-guideline/blob/main/docs/decisions/README.md)、AI レビューの仕組みの決定は [ai-review の決定記録](https://github.com/silmo-yokohama/ai-review/blob/main/docs/decisions/README.md) に書く（共通の [DOC-11](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-11)）。ここには、このリポジトリだけの決定だけを書く。

## 書く基準

共通の [書く基準（DOC-10）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-10) のとおり。

## 決まり

共通の決まりに足す、このリポジトリだけの決まり。

- 分野のフォルダは、下の一覧の 5 つ（`spec/`、`tech/`、`ops/`、`process/`、`review/`）。`review/` には、このリポジトリだけの AI レビューの部分（観点の [`.github/ai-review.md`](../../.github/ai-review.md)、ラベル、きっかけ）の決定だけを書く
- どの分野か迷う決定は、いちばん影響の大きい分野に置き、ほかの分野に関わることは本文の背景に書く
- 分野を変えたいときも、ファイルは動かさない。リンクが切れるため。新しい分野で新しい記録を書き、古い記録を置き換えにする
- `状態` の（）に番号を 2 つ以上書くときは、`一部変更（0022、0023）` のように「、」で区切る。共通の決まりに区切りの書き方がないため、ここで決める
- 一覧の「状態」は、記録の先頭の `状態` と同じ文字にする
- `npm run check:docs`（[scripts/check-decisions.mjs](../../scripts/check-decisions.mjs)）が、置き場所、先頭の書き方、番号、一覧との食い違いを確かめる。`状態` と `変えた記録` の両側のつながりも見る
- 例外として、[0022](process/0022-decision-records-by-category.md) ですべての記録を今の置き場所に、[0023](process/0023-follow-shared-development-rules.md) で先頭を今の書き方に移した。中身は変えていない。ただし、0001 の日付の注釈だけは、新しい先頭に書けないので本文に移した（0023 を参照）
- 例外として、2026-12-16 に、0014、0021、0029 の背景にあった SilMo さんの発言の引用を、SilMo さんの了承を得て言い換えた（[SilMo さんの言葉を書くとき](../development/ai-conduct.md#silmo-さんの言葉を書くとき)）。決めた中身は変えていない

## 一覧

今どうなっているかは「今の形」の文書を読む。決定記録は、なぜそうなったかを追うときに読む。

### 仕様（`spec/`）

画面や機能、数え方など、何を作るかの決定。

| 番号                                                 | 題                                                                        | 状態             | 今の形                                                               |
| ---------------------------------------------------- | ------------------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------- |
| [0002](spec/0002-step3-scope.md)                     | 手順 3 は 3 画面だけにする                                                | 決定             | [ロードマップ](../roadmap.md)                                        |
| [0013](spec/0013-badges-by-opened-time.md)           | NEW と更新の印は、端末でサイトを開いた時刻で決める                        | 決定             | [一覧](../specs/screens.md#一覧)                                     |
| [0014](spec/0014-count-every-view.md)                | 閲覧数は、料理の詳細を開くたびに数える                                    | 決定             | [閲覧数](../specs/data.md#閲覧数)                                    |
| [0025](spec/0025-list-state-stays-in-screen.md)      | 一覧の絞り込みは画面の中だけで持つ                                        | 一部変更（0034） | [一覧](../specs/screens.md#一覧)                                     |
| [0026](spec/0026-nutrition-reference-per-meal.md)    | 栄養の 1 食の目安は、30〜49 歳の男女の平均の 3 分の 1 にする              | 一部変更（0029） | [栄養のグラフ](../specs/screens.md#栄養のグラフ)                     |
| [0028](spec/0028-cut-diagram-by-cut-pattern.md)      | 切り方の図は、食材ではなく切り方ごとの決まった形で描く                    | 決定             | [手順の図解](../specs/screens.md#手順の図解)                         |
| [0029](spec/0029-vitamins-minerals-as-rings.md)      | ビタミンとミネラルを 16 個にし、丸いメーターで出す                        | 一部変更（0032） | [栄養のグラフ](../specs/screens.md#栄養のグラフ)                     |
| [0031](spec/0031-main-nutrients-gauge-radar-tabs.md) | 上の 6 つの栄養は、半円のメーターと六角形のレーダーをタブで切り替えて出す | 決定             | [栄養のグラフ](../specs/screens.md#栄養のグラフ)                     |
| [0032](spec/0032-change-history-only-recipe.md)      | 変更履歴には、作り方を変えたときだけ残す                                  | 決定             | [変更履歴](../specs/data.md#変更履歴)                                |
| [0033](spec/0033-nutrition-advice-by-ai.md)          | 足りない栄養を補うひとことは、AI が登録のときに書く                       | 決定             | [補うひとことの書き方](../specs/overview.md#補うひとことの書き方)    |
| [0034](spec/0034-tag-sheet-and-food-chips.md)        | タグは下から出る画面で選び、食材の候補は検索の欄の下に並べる              | 決定             | [一覧](../specs/screens.md#一覧)                                     |
| [0035](spec/0035-top-page-and-dishes-paths.md)       | トップ画面を / に置き、料理の画面は /dishes の下に移す                    | 一部変更（0036） | [トップ](../specs/screens.md#トップ)                                 |
| [0036](spec/0036-site-footer.md)                     | フッターを全ページ共通にし、ページへの入り口とクレジットを置く            | 決定             | [全ページ共通のフッター](../specs/screens.md#全ページ共通のフッター) |
| [0038](spec/0038-list-show-more.md)                  | 一覧は 20 品ずつ出し、「もっと見る」で足す                                | 決定             | [一覧](../specs/screens.md#一覧)                                     |

### 技術（`tech/`）

使うサービスや部品、データの形、検査の道具など、どう作るかの決定。

| 番号                                                       | 題                                                                                                        | 状態                   | 今の形                                                                                                   |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------- |
| [0001](tech/0001-supabase-and-static-pages.md)             | レシピは Supabase に置き、画面は書き出しで作る                                                            | 一部変更（0014、0042） | [全体の構成](../specs/overview.md#全体の構成)、[ページの作り方](../specs/architecture.md#ページの作り方) |
| [0005](tech/0005-checks-and-tools.md)                      | 自動の検査と、そのための道具                                                                              | 決定                   | [自動の検査](../development/quality.md#自動の検査)                                                       |
| [0006](tech/0006-kitchen-log-is-reference-only.md)         | kitchen-log は参考にとどめる                                                                              | 決定                   | [kitchen-log との関係](../specs/architecture.md#kitchen-log-との関係)                                    |
| [0010](tech/0010-unit-notation-in-units-table.md)          | 分量の書き方は単位ごとに units テーブルで決める                                                           | 決定                   | [単位](../specs/data.md#単位)                                                                            |
| [0012](tech/0012-phase-stage-and-step-tip.md)              | 区切りはフェーズの stage に、手順の補足は tip に持つ                                                      | 決定                   | [材料と手順の形](../specs/data.md#材料と手順の形)                                                        |
| [0024](tech/0024-rebuild-after-save-by-connector.md)       | レシピを保存したら、保存した AI が Vercel のコネクタで画面を組み立て直す                                  | 決定                   | [レシピを保存して画面に出す](../operations/runbook.md#レシピを保存して画面に出す)                        |
| [0027](tech/0027-free-svg-allowlist-rewrite.md)            | 自由な図の SVG は、自前の許可リストで書き直してから埋め込む                                               | 決定                   | [自由な図の SVG](../specs/data.md#自由な図の-svg)                                                        |
| [0030](tech/0030-nutrition-from-food-table.md)             | 栄養の概算は、リポジトリに置いた食品成分表からスクリプトで計算する                                        | 決定                   | [食品成分表](../specs/data.md#食品成分表)、[栄養の出し方](../specs/overview.md#栄養の出し方)             |
| [0037](tech/0037-recipe-photos-via-edge-function.md)       | 料理の写真は、Supabase の Edge Function から Gemini の Nano Banana 3 で描く                               | 決定                   | [写真](../specs/data.md#写真)、[写真を付ける](../operations/runbook.md#写真を付ける)                     |
| [0039](tech/0039-youtube-reading-via-free-key.md)          | YouTube の動画は、無料のキーで Edge Function から読む。概要欄とコメントは YouTube Data API から原文で取る | 一部変更（0040、0041） | [動画を読む](../specs/data.md#動画を読む)、[動画から取り込む](../operations/runbook.md#動画から取り込む) |
| [0040](tech/0040-youtube-keys-split-and-no-stored-text.md) | 動画を読むキーを Gemini 用と YouTube 用の 2 本に分け、YouTube から取った文は残さない                      | 決定                   | [動画を読む](../specs/data.md#動画を読む)、[動画から取り込む](../operations/runbook.md#動画から取り込む) |
| [0041](tech/0041-listening-model-with-busy-retry.md)       | 動画の聞き取りは gemini-3-flash-preview を先に使い、混んでいたら gemini-3.8-flash で 1 回だけ試し直す     | 決定                   | [動画を読む](../specs/data.md#動画を読む)                                                                |

### 運用（`ops/`）

動かし続けるための決定（部品の版上げなど）。

| 番号                                              | 題                                                                           | 状態 | 今の形                                                                                  |
| ------------------------------------------------- | ---------------------------------------------------------------------------- | ---- | --------------------------------------------------------------------------------------- |
| [0009](ops/0009-hold-major-updates.md)            | 対応が追いつかない部品の大きい版上げは止める                                 | 決定 | [大きい版上げを止めている部品](../development/workflow.md#大きい版上げを止めている部品) |
| [0042](ops/0042-keepalive-on-vercel-schedules.md) | Supabase を止めないための毎日の読み出しを、GitHub Actions から Vercel に移す | 決定 | [Supabase を止めない](../operations/runbook.md#supabase-を止めない)                     |

### 開発の進め方（`process/`）

誰が何を決めるか、文書をどこに書くかなど、開発の進め方の決定。

| 番号                                                    | 題                                                                 | 状態                   | 今の形                                                                                                                                                                                                        |
| ------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [0004](process/0004-specs-in-repo-current-only.md)      | 仕様書はリポジトリに置き、今の仕様だけを書く                       | 一部変更（0020）       | [共通: 仕様書の決まり（DOC-04〜DOC-07）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-04)                                                                                        |
| [0018](process/0018-docs-layout-as-model.md)            | 文書の置き方を、ほかの開発リポジトリの見本にする                   | 一部変更（0023）       | [文書の地図](../README.md)                                                                                                                                                                                    |
| [0019](process/0019-ai-merges-when-ready.md)            | マージの条件がそろったら、作業する AI がマージする                 | 一部変更（0021）       | [共通: マージの条件（FLOW-11）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md#flow-11)                                                                                            |
| [0020](process/0020-decision-records-criteria.md)       | 決定記録は書く基準に当たるものだけにし、一覧で今の形を指す         | 一部変更（0022、0023） | [共通: 決定記録（DOC-10〜DOC-14）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-10)                                                                                              |
| [0021](process/0021-narrow-what-needs-silmo-ok.md)      | SilMo さんの OK を、SilMo さんにしか決められない変更に絞る         | 一部変更（0023）       | [共通: OK が要る変更（APV-01〜APV-08）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#ok-required)、[OK が要る変更の当てはめ](../development/workflow.md#ok-が要る変更の当てはめ) |
| [0022](process/0022-decision-records-by-category.md)    | 決定記録を分類ごとのディレクトリに分け、状態をフロントマターに持つ | 一部変更（0023）       | この文書                                                                                                                                                                                                      |
| [0023](process/0023-follow-shared-development-rules.md) | 開発の共通の決まりに従い、このリポジトリには当てはめだけを置く     | 決定                   | [共通の決まり](https://github.com/silmo-yokohama/dev-guideline/blob/v1/README.md)、[変更の進め方](../development/workflow.md)                                                                                 |

### AI レビュー（`review/`）

AI レビューの決定。共通の部分の今の形は [ai-review](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md) が正本で、そのあとの決定は [ai-review の決定記録](https://github.com/silmo-yokohama/ai-review/blob/main/docs/decisions/README.md) に書く。ここにあるのは、共通のリポジトリに移す前の記録。

| 番号                                                     | 題                                                                  | 状態                                     | 今の形                                                                                                                                                                                                                           |
| -------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [0003](review/0003-pr-and-ai-review.md)                  | アプリの変更は PR にし、Routines の AI がレビューする               | 一部変更（0008、0011、0015、0017、0019） | [変更の入口](../development/workflow.md#変更の入口)、[AI レビュー](../development/review.md)                                                                                                                                     |
| [0007](review/0007-how-ai-handles-review-findings.md)    | AI レビューの指摘には、作業する AI が判断して対応する               | 一部変更（0015、0016、0017）             | [共通: 指摘を受けたとき](https://github.com/silmo-yokohama/ai-review/blob/v1/docs/handling-findings.md)                                                                                                                          |
| [0008](review/0008-ai-review-on-github-actions.md)       | AI レビューを GitHub Actions で動かす                               | 一部変更（0017）                         | [AI レビュー](../development/review.md)                                                                                                                                                                                          |
| [0011](review/0011-ai-review-on-ready-and-push.md)       | AI レビューを下書きを外したときと push で動かす                     | 一部変更（0015、0017）                   | [AI レビュー](../development/review.md)                                                                                                                                                                                          |
| [0015](review/0015-review-roles-always-in-parallel.md)   | AI レビューの担当は必ず並べて回し、再レビューでも PR 全体を見る     | 一部変更（0017）                         | [AI レビュー](../development/review.md)                                                                                                                                                                                          |
| [0016](review/0016-commit-bodies-and-finding-replies.md) | コミットに箇条書きの本文を書き、AI レビューの指摘にはすべて返信する | 一部変更（0017）                         | [共通: コミット（FLOW-04〜FLOW-06）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md#flow-04)、[共通: 指摘を受けたとき](https://github.com/silmo-yokohama/ai-review/blob/v1/docs/handling-findings.md) |
| [0017](review/0017-shared-ai-review-repository.md)       | AI レビューの共通の部分を、共通のリポジトリ ai-review に移す        | 決定                                     | [AI レビュー](../development/review.md)                                                                                                                                                                                          |
