# 運用の手順

本番を動かし続けるための手順。使っているサービスと鍵の置き場所は [環境とサービス](environments.md)、変更を入れる流れは [変更の進め方](../development/workflow.md) にある。

## 本番に出す

- アプリの変更は、PR を main にマージすると、Vercel が本番を組み立て直して出す。マージのあとは、Vercel の本番のデプロイが成功したかを確かめる
- データベースの変更は、マージの前に Supabase に適用する（[データベースの変更](../development/workflow.md#データベースの変更)）
- 写真を描く Edge Function（[supabase/functions/](../../supabase/functions/)）を変えたときも、マージの前に Supabase のコネクタで出し直す。JWT の確かめは切ったままにする（[写真を描く仕組み](../specs/data.md#写真を描く仕組み)）

## レシピを保存して画面に出す

レシピの登録、修正、作った感想は、[登録の流れ](../specs/overview.md#登録の流れ) と [直すときの流れ](../specs/overview.md#直すときの流れ) のとおりに Claude Duet の会話で決め、保存の前に中身を見せて OK をもらう。そのあと、Claude Duet が次の順に進める。画面は組み立てのときにレシピを読むので、保存しただけでは画面に出ない（[ページの作り方](../specs/architecture.md#ページの作り方)）。

1. **Supabase に書く:** Supabase のコネクタで、プロジェクト recipe-book に書く。形は [データの仕様](../specs/data.md) のとおり。1 件の保存に要る書き込みは、1 回の実行にまとめ、途中で失敗したら何も残らないようにする
   - 登録: `recipes`（ID は省いて自動で付ける）、取り込みなら `recipe_sources`、`recipe_tags`（新しいタグは先に `tags` に足す）、合わせやすい料理があれば `recipe_pairs`
   - 修正: `recipes` を上書きする。手順、材料、分量を変えたときだけ、`recipe_changes` に作った感想と調整の中身を書く（書かないものは [変更履歴](../specs/data.md#変更履歴)）。前の版は、中身が変わったときだけ自動で `recipe_revisions` に残る。同じ実行の中で、そのレシピの `created_at = now()` の版を取って `recipe_changes.revision_id` に入れる（1 回の実行の中では `now()` が変わらないので、この実行で残った版だけが取れる）。見つからなければ null にする
   - 作った感想だけ: `recipe_changes` だけに書く
2. **組み立て直す:** Vercel のコネクタで、本番のドメインが今向いているデプロイ（READY のもの）をやり直す（`create_deployment` に、そのデプロイの ID と `target: production` を渡す）。何件かまとめて保存したときも、組み立て直しは最後に 1 回にする
   - 本番を戻している最中（下の [戻し方](#戻し方) の Instant Rollback から、打ち消した版を本番に上げるまで）は組み立て直さない。新しいデプロイに本番のドメインが付かないため。データは保存できていて、打ち消した版を本番に上げたあとに本番を 1 回組み立て直すと画面に出る、と会話で伝える
3. **確かめる:** 組み立て直しが成功（READY）したら、本番の画面でそのレシピの詳細を開き、出ていることを確かめて会話で伝える

組み立て直しが失敗しても、データは保存できていて、画面は前のまま出ている。デプロイのログを見て原因を伝え、直せたらもう一度やり直す。READY なのに画面に出ないときは、本番を戻している最中でないかを見る。コネクタが使えないときは、Vercel の画面で本番のデプロイをやり直す（Redeploy）。

## 写真を付ける

料理の写真は、レシピを保存したあとに付ける。あとから付けてもよい。仕組みは [写真を描く仕組み](../specs/data.md#写真を描く仕組み) にある。Claude Duet が、Supabase のコネクタの SQL で次の順に進める。

1. **差し込みを書く:** 料理ごとの差し込みを英語で書く
   - 皿に見える材料（`ingredients`）は、レシピの材料のうち見た目に出るものだけを、切り方や色が分かるように書く。調味料は「a glossy soy-ginger glaze」のように、見た目で書く。ここに書かなかった具は描かせない
   - 器（`vessel`）、盛り付け（`plating`）、テーブルの面（`table`）は、料理に合う家庭の器と食卓にする
   - 光（`light`）は、その料理を食べる時間帯に合わせる。朝は「soft, cool morning light」、昼は「bright but diffused midday light」、夜は「warm early-evening light mixed with the soft glow of a ceiling lamp」のように書く
   - 温かい料理なら `hot` を true にする。湯気が足される
2. **描く:** 次の SQL で頼み、受付番号を受け取る

   ```sql
   select private.call_recipe_photo(jsonb_build_object(
     'action', 'generate',
     'recipeId', 'レシピの ID',
     'dish', jsonb_build_object(
       'nameEn', '…', 'nameRomaji', '…', 'ingredients', '…', 'vessel', '…',
       'plating', '…', 'hot', true, 'light', '…', 'table', '…'
     )
   ));
   ```

   頼みは実行が終わってから送られるので、返事は次の実行で読む。2 枚描くので 1〜2 分かかる。行がないか、`status_code` が空なら、少し待って読み直す

   ```sql
   select status_code, content::jsonb, error_msg, timed_out
   from net._http_response where id = 受付番号;
   ```

3. **見て確かめる:** 返事の `candidates` にある URL を開き、写っているものを並べて、皿に見える材料と比べる。ないはずの具、違う器、文字、崩れた箸や手などが写っていれば、差し込みを直して描き直す。描き直しは 2 回まで。それでも合わなければ写真なしのままにして、会話で伝える。描いた候補は、合わなかったものも含めて最後に 6 で消す
4. **選んでもらう:** 合う候補の URL を会話で見せ、どれにするかを SilMo さんに選んでもらう
5. **付ける:** 選んだ候補の場所を `recipes.photo_path` に書く。付け替えても前の版は残らず、更新の印も付かない

   ```sql
   update public.recipes set photo_path = '選んだ場所' where id = 'レシピの ID';
   ```

6. **残りを消す:** そのレシピのフォルダーにある、付けた 1 枚のほかの画像を消す。消す場所は SQL で選び、Edge Function に渡す

   ```sql
   select private.call_recipe_photo(jsonb_build_object(
     'action', 'cleanup',
     'recipeId', 'レシピの ID',
     'paths', (
       select jsonb_agg(o.name) from storage.objects o
       where o.bucket_id = 'recipe-photos' and o.name like 'レシピの ID/%'
         and o.name <> (select r.photo_path from public.recipes r where r.id = 'レシピの ID')
     )
   ));
   ```

   消すものがないとき（`paths` が null）は呼ばない。Storage の画像は SQL では消さない。中のファイルが残ってしまうため

7. **組み立て直して確かめる:** [レシピを保存して画面に出す](#レシピを保存して画面に出す) の 2 と 3 のとおり。写真と「AI が生成したイメージ」の札が出ていることを確かめる

描けなかったときは、返事の `errors` に理由がある。Gemini のクレジットや前払いの残高が足りないときは、SilMo さんに伝えて止める。

## Supabase を止めない

無料プランは、1 週間ほどデータベースへのアクセスが少ないと止まる。閲覧数の関数が呼ばれるほか、[supabase-keepalive.yml](../../.github/workflows/supabase-keepalive.yml) が毎日 1 回、公開用の鍵でレシピを 1 件読む。リポジトリの変数（Settings > Secrets and variables > Actions > Variables）の `SUPABASE_URL` と `SUPABASE_PUBLISHABLE_KEY` が要る。入っていなければ何もせずに成功で終わる。

止まってしまったときは、Supabase の画面でプロジェクトを再開する。

## 戻し方

- 画面がおかしくなったら、Vercel で 1 つ前のデプロイに戻す（Instant Rollback）
- そのあと、原因の PR を打ち消す PR（revert）を同じ流れで出す
- Instant Rollback のあとは、main に入っても本番のドメインが自動では付かない。打ち消す PR が main に入ってできたデプロイを、Vercel で本番に上げる（Promote）
- 戻している最中に保存したレシピがあれば、本番に上げたあとに本番を 1 回組み立て直す（[レシピを保存して画面に出す](#レシピを保存して画面に出す) の 2）

## 最初に一度だけする設定

| 設定                                                                                                                                               | する人                            | 状態                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | --------------------------------------------------------------------------- |
| ラベル `app-change`、`dependencies` を作る                                                                                                         | Claude                            | 済み                                                                        |
| Claude の GitHub アプリをリポジトリに入れる（作業する AI が使う。レビューには使わない）                                                            | SilMo さん                        | 済み                                                                        |
| AI レビューのトークンを AWS に置き、Actions の予算を決める                                                                                         | SilMo さん（Claude が手順を書く） | [AI レビューの設定](../development/review.md#最初に一度だけする設定) にある |
| Gemini の API キーを Supabase の Edge Function の秘密 `GEMINI_API_KEY` に入れる（[写真を付ける](#写真を付ける) で使う）                            | SilMo さん                        | 済み                                                                        |
| 写真を描く Edge Function `recipe-photo` を JWT の確かめなしで出す（[写真を描く仕組み](../specs/data.md#写真を描く仕組み)）。中身を変えたら出し直す | Claude                            |                                                                             |
| リポジトリの変数 `SUPABASE_URL`、`SUPABASE_PUBLISHABLE_KEY` を入れる（[Supabase を止めない](#supabase-を止めない) で使う）                         | SilMo さん                        | 済み                                                                        |
