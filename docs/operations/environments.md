# 環境とサービス

このアプリが使っているサービス、鍵やトークンの置き場所、お金の決まりの当てはめ（無料の範囲で使うための工夫）をまとめる。使っているサービスとプラン、お金の決まりの当てはめはここが正本で、ほかの文書はここを指す。作業の手順は [運用の手順](runbook.md) にある。

## 使っているサービス

| サービス | プラン                          | 使いみち                                                                                                                                |
| -------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub   | 無料プラン（非公開）            | リポジトリ、PR、自動の検査と AI レビュー（Actions）、部品の更新（Dependabot）                                                           |
| Vercel   | Hobby                           | 画面を載せる。プロジェクト recipe-book。main に入ると本番を、ほかのブランチではプレビューを作る                                         |
| Supabase | 無料プラン（東京）              | データベース。プロジェクト recipe-book（[データの仕様](../specs/data.md)）                                                              |
| AWS      | 無料の範囲                      | AI レビューのトークンを置く。作りは infra リポジトリで管理する                                                                          |
| Claude   | 契約中のサブスク（Max）         | Claude Duet の会話でのレシピの登録と、保存のあとの画面の組み立て直し、AI レビュー                                                       |
| Gemini   | Google AI Pro の API クレジット | 写真の生成（AI Studio のプロジェクト Recipe Book Image）。動画のレシピの読み取りでの使い方は [確かめること](../roadmap.md#確かめること) |

- Vercel のプレビューは、Vercel にログインした状態でないと開けない
- Vercel の Hobby プランは、コミットの作者が違うとデプロイが載らないことがある。作者の決まりは [コミット](../development/workflow.md#コミット) にある

## 鍵、トークン、変数の置き場所

| もの                                                        | 置き場所                                           | 決まり                                                                                                                                                                                                               |
| ----------------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase の公開用の鍵と URL                                 | [src/data/supabase.ts](../../src/data/supabase.ts) | 公開してよい種類の鍵なのでコードに置く（[Supabase とのつなぎ方](../specs/architecture.md#supabase-とのつなぎ方)）                                                                                                    |
| Supabase の書き込みの鍵                                     | Supabase が Edge Function の動く場所に入れる       | 手元にもリポジトリにも置かない。書き込みは Claude Duet が Supabase のコネクタで行う。Edge Function の中では `recipe-photo` だけが、写真を置く・消すのに使う（[写真を描く仕組み](../specs/data.md#写真を描く仕組み)） |
| Vercel の本番のデプロイを作る権限                           | どこにも置かない                                   | 組み立て直しは Claude Duet が Vercel のコネクタで行う（[運用の手順](runbook.md#レシピを保存して画面に出す)）                                                                                                         |
| リポジトリの変数 `SUPABASE_URL`、`SUPABASE_PUBLISHABLE_KEY` | GitHub の Actions の変数                           | Supabase を止めないための読み出しで使う（[運用の手順](runbook.md#supabase-を止めない)）                                                                                                                              |
| Gemini の API キー                                          | Supabase の Edge Function の秘密 `GEMINI_API_KEY`  | SilMo さんが入れた。会話にもリポジトリにも出さない（[写真](../specs/data.md#写真を描く仕組み)）                                                                                                                      |
| 写真を描く Edge Function の合い言葉                         | Supabase の Vault `recipe_photo_token`             | データベースの中で作り、データベースの中だけで使う（[写真](../specs/data.md#写真を描く仕組み)）                                                                                                                      |
| AI レビューのトークン                                       | AWS のパラメータストア                             | 全部の開発リポジトリで 1 つを使う（[トークンの置き場所](../development/review.md#トークンの置き場所)）                                                                                                               |
| GitHub のトークン                                           | Actions が実行ごとに出す                           | ワークフローごとに、要る権限だけを書く                                                                                                                                                                               |

鍵やトークンをリポジトリと画面に置かない決まりは [秘密と個人情報](../development/quality.md#秘密と個人情報) にある。

## 自動で動くもの

| もの                                                                     | いつ動くか                                                                        | 中身                                                                              |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| [ci.yml](../../.github/workflows/ci.yml)                                 | PR と main への push                                                              | 検査と秘密の混入の検査（[自動の検査](../development/quality.md#自動の検査)）      |
| [ai-review.yml](../../.github/workflows/ai-review.yml)                   | `app-change` ラベルの付いた下書きでない PR。手で流す再レビュー（PR の番号を渡す） | AI レビュー（[AI レビュー](../development/review.md)）                            |
| [supabase-keepalive.yml](../../.github/workflows/supabase-keepalive.yml) | 毎日 1 回。手でも流せる                                                           | Supabase を止めないための読み出し（[運用の手順](runbook.md#supabase-を止めない)） |
| [dependabot.yml](../../.github/dependabot.yml)                           | 毎週                                                                              | 部品の更新の PR（[部品の更新](../development/workflow.md#部品の更新)）            |
| Vercel のデプロイ                                                        | main への push と、ほかのブランチへの push                                        | 本番とプレビューを作る                                                            |

## お金の決まり

共通の [お金](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/safety.md#お金) のとおり。新しいサービスや有料の機能を足す前に、無料の範囲で収まるかを確かめ、決定記録に残す。

無料の範囲で使うために気をつけていること:

- **Supabase:** 1 週間ほどアクセスが少ないと止まる。毎日 1 回読んで防ぐ（[運用の手順](runbook.md#supabase-を止めない)）
- **AI レビュー:** サブスクの利用量を使う。作業中の PR は下書きにしておき、レビューを動かさない（[PR の流れ](../development/workflow.md#pr-の流れ)）
- **Gemini:** 写真は Google AI Pro に付く月 10 ドルの API クレジットの中で描く。サブスクの外でお金がかかるので、SilMo さんが決めた例外にあたる（[決定記録 0037](../decisions/tech/0037-recipe-photos-via-edge-function.md)）。前払いの残高を自動で足す設定は切ってある。1 回の呼び出しで 2 枚描き、描き直しは 2 回まで（[写真を付ける](runbook.md#写真を付ける)）
- **Vercel の画像の変換:** 詳細の写真を画面の幅に縮めて出すのに使う。Hobby はお金がかからず、無料の上限を超えると変換が止まるだけ。写真は料理ごとに 1 枚なので上限に届かない見込み
- **GitHub Actions:** 非公開のリポジトリは、無料で使える時間に上限がある。予算の決め方は [AI レビュー](../development/review.md#最初に一度だけする設定) にある
