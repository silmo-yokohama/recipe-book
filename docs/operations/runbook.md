# 運用の手順

本番を動かし続けるための手順。使っているサービスと鍵の置き場所は [環境とサービス](environments.md)、変更を入れる流れは [変更の進め方](../development/workflow.md) にある。

## 本番に出す

- アプリの変更は、PR を main にマージすると、Vercel が本番を組み立て直して出す。マージのあとは、Vercel の本番のデプロイが成功したかを確かめる
- データベースの変更は、マージの前に Supabase に適用する（[データベースの変更](../development/workflow.md#データベースの変更)）

## レシピを直したあと画面に出す

画面は組み立てのときに Supabase を読む（[ページの作り方](../specs/architecture.md#ページの作り方)）。Claude Duet の会話でレシピを登録したり直したりしても、組み立て直すまで画面は前のままになる。今は、Vercel の画面で本番のデプロイをやり直す（Redeploy）。登録のあとに自動で組み立て直す仕組みは、[作る順番](../roadmap.md) の 4 番目で入れる。

## Supabase を止めない

無料プランは、1 週間ほどデータベースへのアクセスが少ないと止まる。閲覧数の関数が呼ばれるほか、[supabase-keepalive.yml](../../.github/workflows/supabase-keepalive.yml) が毎日 1 回、公開用の鍵でレシピを 1 件読む。リポジトリの変数 `SUPABASE_URL` と `SUPABASE_PUBLISHABLE_KEY` が要る。入っていなければ何もしない。

止まってしまったときは、Supabase の画面でプロジェクトを再開する。

## 戻し方

- 画面がおかしくなったら、Vercel で 1 つ前のデプロイに戻す（Instant Rollback）
- そのあと、原因の PR を打ち消す PR（revert）を同じ流れで出す

## 最初に一度だけする設定

| 設定                                                                                    | する人                            | 状態                                                                        |
| --------------------------------------------------------------------------------------- | --------------------------------- | --------------------------------------------------------------------------- |
| ラベル `app-change`、`dependencies` を作る                                              | Claude                            | 済み                                                                        |
| Claude の GitHub アプリをリポジトリに入れる（作業する AI が使う。レビューには使わない） | SilMo さん                        | 済み                                                                        |
| AI レビューのトークンを AWS に置き、Actions の予算を決める                              | SilMo さん（Claude が手順を書く） | [AI レビューの設定](../development/review.md#最初に一度だけする設定) にある |
| リポジトリの変数 `SUPABASE_URL`、`SUPABASE_PUBLISHABLE_KEY` を入れる                    | SilMo さん                        | [Supabase を止めない](#supabase-を止めない) で使う                          |
