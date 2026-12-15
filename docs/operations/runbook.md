# 運用の手順

本番を動かし続けるための手順。使っているサービスと鍵の置き場所は [環境とサービス](environments.md)、変更を入れる流れは [変更の進め方](../development/workflow.md) にある。

## 本番に出す

- アプリの変更は、PR を main にマージすると、Vercel が本番を組み立て直して出す。マージのあとは、Vercel の本番のデプロイが成功したかを確かめる
- データベースの変更は、マージの前に Supabase に適用する（[データベースの変更](../development/workflow.md#データベースの変更)）

## レシピを保存して画面に出す

レシピの登録、修正、作った感想は、[登録の流れ](../specs/overview.md#登録の流れ) と [直すときの流れ](../specs/overview.md#直すときの流れ) のとおりに Claude Duet の会話で決め、保存の前に中身を見せて OK をもらう。そのあと、Claude Duet が次の順に進める。画面は組み立てのときにレシピを読むので、保存しただけでは画面に出ない（[ページの作り方](../specs/architecture.md#ページの作り方)）。

1. **Supabase に書く:** Supabase のコネクタで、プロジェクト recipe-book に書く。形は [データの仕様](../specs/data.md) のとおり。1 件の保存に要る書き込みは、1 回の実行にまとめ、途中で失敗したら何も残らないようにする
   - 登録: `recipes`（ID は省いて自動で付ける）、取り込みなら `recipe_sources`、`recipe_tags`（新しいタグは先に `tags` に足す）、合わせやすい料理があれば `recipe_pairs`
   - 修正: `recipes` を上書きし、`recipe_changes` に作った感想と調整の中身を書く。前の版は自動で `recipe_revisions` に残るので、その ID を `recipe_changes.revision_id` に入れる
   - 作った感想だけ: `recipe_changes` だけに書く
2. **組み立て直す:** Vercel のコネクタで、プロジェクト recipe-book の本番の最新のデプロイをやり直す（`create_deployment` に、そのデプロイの ID と `target: production` を渡す）。何件かまとめて保存したときも、組み立て直しは最後に 1 回にする
3. **確かめる:** 組み立て直しが成功（READY）したら、本番の画面でそのレシピの詳細を開き、出ていることを確かめて会話で伝える

組み立て直しが失敗しても、データは保存できていて、画面は前のまま出ている。デプロイのログを見て原因を伝え、直せたらもう一度やり直す。コネクタが使えないときは、Vercel の画面で本番のデプロイをやり直す（Redeploy）。

## Supabase を止めない

無料プランは、1 週間ほどデータベースへのアクセスが少ないと止まる。閲覧数の関数が呼ばれるほか、[supabase-keepalive.yml](../../.github/workflows/supabase-keepalive.yml) が毎日 1 回、公開用の鍵でレシピを 1 件読む。リポジトリの変数（Settings > Secrets and variables > Actions > Variables）の `SUPABASE_URL` と `SUPABASE_PUBLISHABLE_KEY` が要る。入っていなければ何もせずに成功で終わる。

止まってしまったときは、Supabase の画面でプロジェクトを再開する。

## 戻し方

- 画面がおかしくなったら、Vercel で 1 つ前のデプロイに戻す（Instant Rollback）
- そのあと、原因の PR を打ち消す PR（revert）を同じ流れで出す

## 最初に一度だけする設定

| 設定                                                                                                                       | する人                            | 状態                                                                        |
| -------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | --------------------------------------------------------------------------- |
| ラベル `app-change`、`dependencies` を作る                                                                                 | Claude                            | 済み                                                                        |
| Claude の GitHub アプリをリポジトリに入れる（作業する AI が使う。レビューには使わない）                                    | SilMo さん                        | 済み                                                                        |
| AI レビューのトークンを AWS に置き、Actions の予算を決める                                                                 | SilMo さん（Claude が手順を書く） | [AI レビューの設定](../development/review.md#最初に一度だけする設定) にある |
| リポジトリの変数 `SUPABASE_URL`、`SUPABASE_PUBLISHABLE_KEY` を入れる（[Supabase を止めない](#supabase-を止めない) で使う） | SilMo さん                        | 済み                                                                        |
