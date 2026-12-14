---
状態: 決定
日付: 2026-12-15
変えた記録: 0018, 0020, 0021, 0022
---

# 0023. 開発の共通の決まりに従い、このリポジトリには当てはめだけを置く

## 背景

ブランチ、コミット、PR、マージの条件、SilMo さんの OK が要る範囲、品質の決まり、決定記録の書き方は、このリポジトリの `docs/development/` と `docs/decisions/README.md` に書いていた。SilMo さんは、このリポジトリをほかの開発プロジェクトの見本にしたいと考えている。ただ、写す形では、決まりを直すたびに全部のリポジトリを直すことになり、ずれていく（課題 #24）。

そこで、開発の共通の決まりを共通のリポジトリ ai-review の `rules/` に移した（[ai-review の決定記録 0002](https://github.com/silmo-yokohama/ai-review/blob/main/docs/decisions/development-rules/0002-shared-development-rules.md)）。このリポジトリでは、共通の決まりと重なる部分をどう扱うかを決める必要があった。

あわせて、共通の決定記録の書き方は、フロントマターの項目が `状態`、`日付`、`変えた記録` で、どの記録を変えたかを新しい記録の側に書く。このリポジトリの書き方（`status`、`changed_by`、`date` で、古い記録の側に書く）とは違っていた。

## 決定

- 共通の決まりは写さず、`https://github.com/silmo-yokohama/ai-review/blob/v1/rules/…` で指す。このリポジトリには、共通の決まりの技術への当てはめ（OK が要る変更に当たる部品やファイル、検査のコマンド、データベースの変更の手順、部品の更新の設定、大きい版上げを止めている部品）と、このリポジトリだけの決まりだけを置く
- 文書の形は、ai-review の [新しいプロジェクトのひな形](https://github.com/silmo-yokohama/ai-review/blob/v1/templates/project/README.md) にそろえる。新しいプロジェクトは、このリポジトリを写すのではなく、そのひな形から始める。このリポジトリは、ひな形を埋めた例として読む
- Supabase の公開用の鍵を `src/data/supabase.ts` に置くことと、gitleaks にその値だけを見逃させることは、共通の [秘密](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/safety.md#秘密) の決まりで SilMo さんの OK が要る。2026-12-15 に SilMo さんが OK を出し、今のまま残す
- 決定記録の先頭は共通の書き方にそろえる。今までの 22 件の先頭も、一度だけ共通の書き方に移した。中身は変えていない。ただし、[0001](../tech/0001-supabase-and-static-pages.md) の日付に付けていた注釈（書いた日で、決めた日ではない）は、新しい先頭に注釈を書けないので、本文の背景に 1 文で移した。この移し替えは「一度マージした記録は書き換えない」の例外とする
- 分野のフォルダ（`spec/`、`tech/`、`ops/`、`process/`、`review/`）と、食い違いを確かめる検査（`npm run check:docs`）は残す

[0018](0018-docs-layout-as-model.md) の写し方の置き場所、[0020](0020-decision-records-criteria.md) の書く基準の置き場所、[0021](0021-narrow-what-needs-silmo-ok.md) の OK が要る変更の一覧の置き場所、[0022](0022-decision-records-by-category.md) のフロントマターの項目を、この形に変える。今の形は [変更の進め方](../../development/workflow.md) と [決定記録の README](../README.md) にある。

## ほかの案

- **このリポジトリの決まりを残し、共通の決まりと二重に持つ:** 共通の決まりを読まなくても済むが、直すたびに 2 か所を直すことになり、ずれる。ずれたときにどちらが正しいかも分からなくなる
- **決定記録の先頭は今の書き方のまま残し、新しい記録から共通の書き方にする:** 古い記録を書き換えずに済むが、書き方が二通りになり、検査も両方を読むことになる。ほかのプロジェクトが写す見本としても分かりにくい

## 結果

- 共通の [部品の取り込み](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/safety.md#部品の取り込み) に従い、CI の `npm ci` にも `--ignore-scripts` を付ける。インストールスクリプトを持つ部品は、macOS だけで使う `fsevents` だけで、CI では入らないため、例外は要らない
- 共通の決まりを直せば、このリポジトリにもそのまま効く。ai-review を直す PR はすべて SilMo さんの OK が要るので、OK が要る範囲がいつの間にかゆるむことはない
- 作業する AI と AI レビューは、作業の前に共通の決まりも読む必要がある
- 古い PR のコメントにある、決定記録の先頭の書き方は今と違う
