# レビューの前提

AI レビューの担当が、レビューの前に読む資料。このアプリに当てはまらない指摘を出さず、当てはまる問題を見落とさないために、作りと制約をまとめる。中身の正本はそれぞれのリンク先で、ここは要点だけを書く。

## どんなアプリか

- SilMo さん個人のレシピ帳。使う人は SilMo さんと家族だけで、スマホで見る（[全体の仕様](../specs/overview.md#目的)）
- 画面は見るだけ。レシピの書き込みは、Claude Duet との会話から Supabase のコネクタで行う。画面にはログインも入力フォームもない
- ログインなしで開けるが、検索エンジンには出さない
- お金の決まりは共通の [お金（COST）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/cost.md) のとおり。このリポジトリでの当てはめは [お金の決まり](../operations/environments.md#お金の決まり)、使うサービスとプランは [環境とサービス](../operations/environments.md#使っているサービス) にある

## 技術の組み合わせと版

版の正本は [package.json](../../package.json) と [.nvmrc](../../.nvmrc)。

| 部分     | 使うもの                                                                                                                         |
| -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 実行環境 | Node.js 24                                                                                                                       |
| 画面     | Next.js 16（App Router、`cacheComponents` オン）、React 19、TypeScript（strict）                                                 |
| 見た目   | Tailwind CSS 4。色は `@theme` に 1 か所で持つ                                                                                    |
| データ   | Supabase（PostgreSQL、東京）。supabase-js は使わず `fetch` で読む                                                                |
| 写真     | Supabase の Edge Function（Deno、1 ファイル）から Gemini API（Nano Banana 3）を呼ぶ。描いた写真は Storage の公開のバケットに置く |
| 置き場所 | Vercel                                                                                                                           |
| 検査     | ESLint、Prettier、Vitest、gitleaks、Dependabot                                                                                   |

Next.js 16 は、学習データにある版と API や決まりが違うことがある。Next.js の書き方を指摘する前に、`node_modules/next/dist/docs/` の該当するページを読む。

## 作りの決まり

- ページはビルドのときに書き出す（SSG）。検索と絞り込みはブラウザの中でする（[ページの作り方](../specs/architecture.md#ページの作り方)）
- コードは 4 つの層に分ける。決まりの層は React と Supabase を使わない（[層の分け方](../specs/architecture.md#層の分け方)）
- 同じ値や決まりを 2 か所に書かない（[置き場所](../specs/architecture.md#同じことを-2-か所に書かない)）
- 書き方とテストの決まりは [品質の決まり](quality.md) にある

## 安全の前提

当てはまるかどうかを判断するときの前提。前提そのものを崩す変更（ログインを足す、書き込みを足すなど）は、それだけで重く見る。

- **書き込み:** 画面から書けるのは閲覧数だけで、データベースの関数 `count_recipe_view` を通す（[閲覧数](../specs/data.md#閲覧数)）。テーブルには「読むのは誰でも、書くのは不可」の RLS を付ける
- **写真を描く Edge Function:** 画面からは呼ばない。JWT の確かめは切り、データベースの中で作った合い言葉で守る。呼ぶのはデータベースの `private` スキーマの関数だけ。Gemini の API キーと Supabase の秘密の鍵は Edge Function の動く場所にだけある（[写真を描く仕組み](../specs/data.md#写真を描く仕組み)）
- **鍵:** 共通の [秘密（SEC-01〜SEC-03）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/secrets.md#sec-01) のとおり。このリポジトリで画面とリポジトリに置いてよい鍵は、[Supabase とのつなぎ方](../specs/architecture.md#supabase-とのつなぎ方) に書いたものだけ
- **外から来るもの:** レシピの文や SVG は、会話から登録されたデータで、元は他人のサイトや動画のこともある。HTML に出すときは、そのまま埋め込まない
- **ログインと CSRF:** 画面にはログインもフォームもないので、セッションの不備や CSRF は、それを足す変更でだけ当てはまる
- **個人情報:** 共通の [個人的なこと（SEC-04）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/secrets.md#sec-04) のとおり。このリポジトリでは、レシピの感想、調整の理由、元から変えた点の理由、栄養の総評と補うひとことや、seed、テストのデータ、画面の固定の文に、家族の好みや体のことが入っていないかを見る（[データの仕様](../specs/data.md#テーブル)）
