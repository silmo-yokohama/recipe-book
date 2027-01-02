# コードの作り

画面のコード（Next.js）の作り方の決まり。データの形は [data.md](data.md)、画面の中身は [screens.md](screens.md) にある。

## ページの作り方

- ページはすべて、Vercel が組み立てるときに Supabase からまとめて読み、静的なページとして書き出す。開くたびには Supabase を読まない
- サーバーで動くのは、Supabase を止めないための関数（`src/app/api/keepalive/route.ts`）だけ。Vercel の決まった時刻の実行から呼ぶ（[Supabase を止めない](../operations/runbook.md#supabase-を止めない)）
- そのため、Supabase のレシピを直しても、組み立て直すまで画面は前のままになる。登録や修正で保存したあとは、保存した AI が Vercel のコネクタで本番を組み立て直す（[レシピを保存して画面に出す](../operations/runbook.md#レシピを保存して画面に出す)）。理由は [決定記録 0024](../decisions/tech/0024-rebuild-after-save-by-connector.md) にある
- 検索、絞り込み、並び替えは、書き出しておいたレシピをもとに画面の中で行う
- 画面の中で動かすのは次の部分だけにし、ほかは組み立てのときに作り切る
  - 一覧の検索と絞り込み、閲覧数の記録とよく見る順
  - トップのあいさつとおまかせ、最近見たレシピ、新しく入った・変わった料理
  - 人前の切り替え、栄養のメーターとレーダーの切り替え、料理のコピー、「いっしょに作るなら」に出す料理の選び出し
- 組み立てのときに読んだレシピは、ページのあいだで使い回す（Next.js の `use cache`）。レシピのページは全部の ID を書き出し、レシピが 1 件もないときは、見つからないページになる ID を 1 つだけ書き出す（動的な住所のページは、ID が 0 個だとビルドが止まるため）
- どのページも、全体を静的に書き出せているかを組み立てのときに確かめる（`ensureStatic`）

実装: [src/data/catalog.ts](../../src/data/catalog.ts)、[ページ](../../src/app/)

## Supabase とのつなぎ方

- 使う鍵は公開用の鍵（publishable key）だけ。公開してよい種類の鍵なので、接続先の URL と一緒に、読み出しの層の 1 ファイルにだけ置く
- 書き込みの鍵は、画面とリポジトリのどちらにも置かない
- 料理の写真は、Storage の公開の URL を Vercel の画像の変換（next/image）に通して読む。通してよい住所は `next.config.ts` が `PHOTO_BASE_URL` から作る。写真の場所から URL を作るのは読み出しの層（[写真](data.md#写真)）
- 写真を描く `recipe-photo` と動画を読む `recipe-video` の Edge Function は画面から呼ばない。リポジトリの [supabase/functions/](../../supabase/functions/) に置き、Supabase のコネクタで出す。関数のフォルダーの `index.ts` と共通の `_shared/` だけで動かし、npm の部品を使わないので、Node のテストからも読める（[Edge Function の呼び方](data.md#edge-function-の呼び方)）
- 画面から Supabase に直接つなぐのは閲覧数だけ。詳細を開くと `count_recipe_view` を呼び、よく見る順を選んだときだけ `recipe_view_counts` を読む
- Supabase へは部品（supabase-js）を足さず、REST の素の読み出し（`fetch`）でつなぐ

## 層の分け方

上の層は下の層だけを使う。下の層は上の層を知らない。

| 層           | 置き場所          | 中身                                                                                                                                                                                                        |
| ------------ | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 決まり       | `src/domain/`     | 人前の計算と分量の書き方、手順の `{3}` の読み取り、一覧の検索・絞り込み・並び替え、NEW と更新の判定、カテゴリーの名前・色・絵。React も Supabase も知らない、入力と出力だけの関数にし、全部にテストを付ける |
| 読み出し     | `src/data/`       | Supabase から読み、決まりの層の形に直して中身を確かめる。おかしなデータなら、組み立ての段階で止める                                                                                                         |
| 見た目の部品 | `src/components/` | カード、チップ、ボタン、色付きの表紙と、それを組んだ画面の中身。画面の中で動かす部分もここに置く。太い枠、影、角の丸みは部品の中だけで決める                                                                |
| 画面         | `src/app/`        | ページ。読み出しと部品を組み合わせるだけで、計算は書かない                                                                                                                                                  |

## 同じことを 2 か所に書かない

- 掛け算する単位かどうかは、`units` テーブルを正にする。コードに単位の名前を並べない
- カテゴリーの日本語名、色、絵は 1 つの表にまとめ、一覧の表紙、詳細のチップ、絞り込みのチップが同じ表を見る
- 色、影、文字の種類は、カンプの値を Tailwind のテーマ（`src/app/globals.css` の `@theme`）に 1 回だけ書く。字は `src/app/layout.tsx` で next/font が Google Fonts から読み込む
- 部品どうしでそろえる見た目（太い枠、押したときの動き、詳細の大きな絵の枠）は [src/components/styles.ts](../../src/components/styles.ts) に書く
- ページの住所は [src/domain/paths.ts](../../src/domain/paths.ts) にだけ書く
- 写真の公開の URL の頭は [src/data/supabase.ts](../../src/data/supabase.ts) の `PHOTO_BASE_URL` にだけ書く。画像の変換に通してよい住所（`next.config.ts`）も、これから作る。Edge Function は Node の外で動くので同じ値を読めず、自分で URL を作る。2 つが同じ URL を作ることはテストで確かめる
- Supabase のテーブルの型は、Supabase から自動で作る型の定義を使い、手で書き写さない。材料と手順のような JSON の列の中身だけは、読み出しの層で形を確かめる

## kitchen-log との関係

前に作った kitchen-log（Astro）の考え方は参考にするが、コードは写さない。理由は [決定記録 0006](../decisions/tech/0006-kitchen-log-is-reference-only.md) にある。
