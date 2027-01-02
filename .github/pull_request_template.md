<!--
アプリの変更の PR には `app-change` ラベルを付ける。進め方は docs/development/workflow.md にある。
-->

## 何を変えたか

<!-- 変える前と後を、見る人の目線で短く -->

## 目的と背景

<!--
なぜ変えるのか。AI レビューはここを読んで判断する。決定記録があればリンク。
計画は issue だけに置き、ここへ写さない（計画の OK で兼ねる所だけは、下の「SilMo さんの OK」に写す）。決まりは共通の ROLE-10（https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/roles.md#role-10）にある。
issue があれば「Closes #」に番号を書き、なければその行を消す。
公開リポジトリの、まだ知られていない脆弱性の直しは、中身を書かない（共通の ROLE-10）。
-->

Closes #

## 確かめたこと

<!-- 手元で確かめたこと。画面が変わるときは、release のプレビューか、前と後の画面の写真で見るところ -->

## AI の使い方

<!-- 共通の FLOW-07（https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md#flow-07）のとおりに書く -->

## SilMo さんの OK

<!--
マージの前に SilMo さんの OK が要るかと、その理由。どんな変更で要るかは、共通の決まり（dev-guideline の rules/approval.md の APV-01〜APV-08）と、.github/ai-review-rules.yml と、docs/development/workflow.md の「OK が要る変更の当てはめ」にある。迷ったら「要る」にする。
要るときは、どの ID に当たるかを書く。
-->

要る／要らない:

## 受け入れる警告

<!--
AI レビューの警告のうち、直さずにマージしたいものを、1 件ずつ理由と一緒に書く。理由のない警告が残るとマージ不可になる。
SilMo さんが受け入れてよいと言ったものだけを残してマージする。なければ「なし」。
-->

なし

## チェック

- [ ] 題が「種類: 変えたこと」の形で、上げる版に合っている（docs/development/workflow.md の「版とリリースノート」）
- [ ] `npm run check` が手元で通る
- [ ] 仕様が変わるなら、`docs/specs` を同じ PR で直した（今の仕様だけを書き、古い仕様は消した）
- [ ] 決定記録の書く基準（dev-guideline の DOC-10）に当たる決定があれば、`docs/decisions` に決定記録を足した
- [ ] 新しいコードのファイルの頭に `// 仕様:` の行がある
- [ ] 決まりの層と読み出しの層の変更に、テストを足した
- [ ] データベースを変えるなら、migration を足し、データの仕様と ER 図を直し、型を作り直した
- [ ] 鍵、トークン、個人的なことを入れていない
- [ ] 画面が変わるなら、release のプレビューか、前と後の画面の写真を SilMo さんに見てもらう
