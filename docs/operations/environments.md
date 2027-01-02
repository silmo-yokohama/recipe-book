# 環境とサービス

このアプリが使っているサービス、鍵やトークンの置き場所、お金の決まりの当てはめ（無料の範囲で使うための工夫）をまとめる。使っているサービスとプラン、お金の決まりの当てはめはここが正本で、ほかの文書はここを指す。作業の手順は [運用の手順](runbook.md) にある。

## 使っているサービス

| サービス                   | プラン                                   | 使いみち                                                                                                                                                                                        |
| -------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub                     | 無料プラン（公開）                       | リポジトリ、PR、自動の検査と AI レビュー（Actions）、版のタグとリリースノート、部品の更新（Dependabot）                                                                                         |
| Vercel                     | Hobby                                    | 画面を載せる。プロジェクト recipe-book。main に入ると本番を、release のブランチではプレビューを作る（[自動で動くもの](#自動で動くもの)）。決まった時刻の実行（Schedules）で Supabase を毎日読む |
| Supabase                   | 無料プラン（東京）                       | データベース。プロジェクト recipe-book（[データの仕様](../specs/data.md)）                                                                                                                      |
| AWS                        | 無料の範囲                               | AI レビューのトークンを置く。作りは infra リポジトリで管理する                                                                                                                                  |
| Claude                     | 契約中のサブスク（Max）                  | Claude Duet の会話でのレシピの登録と、保存のあとの画面の組み立て直し、AI レビュー                                                                                                               |
| Gemini                     | Google AI Pro の API クレジット          | 写真の生成（AI Studio のプロジェクト Recipe Book Image）                                                                                                                                        |
| Gemini と YouTube Data API | 無料の枠（課金を設定しないプロジェクト） | 動画のレシピの読み取り（[動画を読む](../specs/data.md#動画を読む)）                                                                                                                             |

- レシピのデータと写真のバックアップは、非公開のリポジトリ `silmo-yokohama/recipe-book-backup` に置く。取り方と戻し方は、そこの README が正本
- Vercel のプレビューは、Vercel にログインした状態でないと開けない
- Vercel の Hobby プランは、コミットの作者が違うとき、デプロイを載せないことがある。作者の決まりは [コミット](../development/workflow.md#コミット) にある

## 鍵、トークン、変数の置き場所

| もの                                                                | 置き場所                                                                                                       | 決まり                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase の公開用の鍵と URL                                         | [src/data/supabase.ts](../../src/data/supabase.ts)                                                             | 公開してよい種類の鍵なのでコードに置く（[Supabase とのつなぎ方](../specs/architecture.md#supabase-とのつなぎ方)）                                                                                                                               |
| Supabase の書き込みの鍵                                             | Supabase が Edge Function の動く場所に入れる                                                                   | 手元にもリポジトリにも置かない。書き込みは Claude Duet が Supabase のコネクタで行う。Edge Function の中では、合い言葉の確かめに使うほか、`recipe-photo` だけが写真を置く・消すのに使う（[写真を描く仕組み](../specs/data.md#写真を描く仕組み)） |
| Vercel の本番のデプロイを作る権限                                   | どこにも置かない                                                                                               | 組み立て直しは Claude Duet が Vercel のコネクタで行う（[運用の手順](runbook.md#レシピを保存して画面に出す)）                                                                                                                                    |
| 画像生成の Gemini の API キー（前払い）                             | Supabase の Edge Function の秘密 `GEMINI_IMAGE_API_KEY`                                                        | SilMo さんが入れる。会話にもリポジトリにも出さない。入れたかどうかは [最初に一度だけする設定](runbook.md#最初に一度だけする設定) の状態の欄にある（[写真](../specs/data.md#写真を描く仕組み)）                                                  |
| 写真を描く Edge Function の合い言葉                                 | Supabase の Vault `recipe_photo_token`                                                                         | データベースの中で作り、データベースの中だけで使う（[写真](../specs/data.md#写真を描く仕組み)）                                                                                                                                                 |
| 動画を読む API キー（文字おこしの Gemini と YouTube の 2 本、無料） | Supabase の Edge Function の秘密 `GEMINI_TRANSCRIPT_API_KEY`（Gemini）と `YOUTUBE_API_KEY`（YouTube Data API） | 動画を読むのに使う。課金を設定していないプロジェクトで SilMo さんが作り、SilMo さんが入れる。会話にもリポジトリにも出さない（[動画を読む](../specs/data.md#動画を読む)）                                                                        |
| 動画を読む Edge Function の合い言葉                                 | Supabase の Vault `recipe_video_token`                                                                         | データベースの中で作り、データベースの中だけで使う（[動画を読む](../specs/data.md#動画を読む)）                                                                                                                                                 |
| AI レビューのトークン                                               | AWS のパラメータストア                                                                                         | 全部の開発リポジトリで 1 つを使う（[トークンの置き場所](../development/review.md#トークンの置き場所)）                                                                                                                                          |
| GitHub のトークン                                                   | Actions が実行ごとに出す                                                                                       | ワークフローごとに、要る権限だけを書く                                                                                                                                                                                                          |

鍵やトークンをリポジトリと画面に置かない決まりは [秘密と個人情報](../development/quality.md#秘密と個人情報) にある。

## 自動で動くもの

| もの                                                                           | いつ動くか                                                                                                   | 中身                                                                                                  |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| [ci.yml](../../.github/workflows/ci.yml)                                       | PR と main への push                                                                                         | 検査と秘密の混入の検査（[自動の検査](../development/quality.md#自動の検査)）                          |
| [ai-review.yml](../../.github/workflows/ai-review.yml)                         | `app-change` ラベルの付いた下書きでない PR。手で流す再レビュー（PR の番号を渡す）                            | AI レビュー（[AI レビュー](../development/review.md)）                                                |
| [version.yml](../../.github/workflows/version.yml)                             | main へ出す PR。題を直したときも動く                                                                         | PR の題の形の検査（[自動の検査](../development/quality.md#自動の検査)）                               |
| [release.yml](../../.github/workflows/release.yml)                             | main への push                                                                                               | 版のタグとリリースノートの公開（[版とリリースノート](../development/workflow.md#版とリリースノート)） |
| [branches.yml](../../.github/workflows/branches.yml)                           | PR のマージ。名前を指して消すときは手で流す                                                                  | 使い終わったブランチを消す（[使い終わったブランチ](../development/workflow.md#使い終わったブランチ)） |
| Vercel の決まった時刻の実行（[vercel.json](../../vercel.json) の `schedules`） | 毎日                                                                                                         | Supabase を止めないための読み出し（[運用の手順](runbook.md#supabase-を止めない)）                     |
| [dependabot.yml](../../.github/dependabot.yml)                                 | 毎週                                                                                                         | 部品の更新の PR（[部品の更新](../development/workflow.md#部品の更新)）                                |
| Vercel のデプロイ                                                              | main と release のブランチへの push。ほかのブランチでは動かない（[vercel.json](../../vercel.json) の `git`） | 本番とプレビューを作る                                                                                |

## お金の決まり

共通の [お金（COST）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/cost.md) のとおり。新しいサービスや有料の機能を足す前に、無料の範囲で収まるかを確かめ、決定記録に残す。

無料の範囲で使うために気をつけていること:

- **Supabase:** 1 週間ほどアクセスが少ないと止まる。毎日読んで防ぐ（[運用の手順](runbook.md#supabase-を止めない)）
- **AI レビュー:** サブスクの利用量を使う。作業中の PR は下書きにしておき、レビューを動かさない（[PR の流れ](../development/workflow.md#pr-の流れ)）
- **Gemini:** 写真は Google AI Pro に付く月 10 ドルの API クレジットの中で描く。サブスクの外でお金がかかるので、SilMo さんが決めた例外にあたる（[決定記録 0037](../decisions/tech/0037-recipe-photos-via-edge-function.md)）。前払いの残高を自動で足す設定は切ってある。1 回の呼び出しで 2 枚描き、描き直しは 2 回まで（[写真を付ける](runbook.md#写真を付ける)）
- **動画の読み取り:** 課金を設定していない Google のプロジェクトのキーで、無料の枠の中だけで読む。上限を超えると止まり、お金はかからない。Gemini の無料の枠では、YouTube の動画を読めるのは 1 日 8 時間分まで。YouTube Data API は 1 日 10,000 回分の枠があり、1 本読むのに 2 回分ほど使う。このプロジェクトに課金を設定しない。設定すると無料の枠を超えた分にお金がかかるようになる（[決定記録 0039](../decisions/tech/0039-youtube-reading-via-free-key.md)）
- **Vercel のデプロイ:** Hobby で作れるのは 1 日 100 回まで。ほかのアプリと合わせて数える。使い切らないように、push で動くデプロイを main と release だけにしている（共通の [FLOW-15](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md#flow-15)）
- **Vercel の画像の変換:** 料理の詳細（上の大きな写真と、「いっしょに作るなら」の相手の料理）、一覧とトップのカード、最近見たレシピ、おまかせの 1 品の写真を、出す大きさに縮める。Hobby はお金がかからず、無料の上限は月 5,000 回。上限を超えると、まだ変換していない写真だけが出なくなる（変換済みのものは出続ける）。写真は料理ごとに 1 枚だが、出す場所と端末の画面の細かさごとに別の変換になるので、1 枚あたり十数種類になりうる。変換した画像は 31 日使い回し、そのあとに開くと変換を数え直す（`next.config.ts` の `minimumCacheTTL`）。写真は同じ場所に上書きしないので、長く使い回しても古い写真は出ない。写真を消しても、縮めた画像はその間 Vercel に残り、変換の住所を知っていれば開ける。料理が増えたら Vercel の使用量の画面で変換の数を確かめる
- **Vercel の決まった時刻の実行:** Hobby は月 5,000 回まで無料。使うのは [毎日の読み出し](runbook.md#supabase-を止めない) だけ
- **GitHub Actions:** 公開のリポジトリなので、GitHub が用意する標準の実行環境は時間の上限なしに無料で使える。大きい実行環境（larger runners）は公開でもお金がかかるので使わない。予算の決め方は [AI レビュー](../development/review.md#最初に一度だけする設定) にある
