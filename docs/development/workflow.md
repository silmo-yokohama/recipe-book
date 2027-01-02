# 変更の進め方（recipe-book）

このリポジトリだけの進め方。ブランチ、コミット、PR、マージの流れは、共通の [変更の進め方（FLOW）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md) に従う。ここには、技術で違うところと、このリポジトリだけの決まりを書く。

## 変更の入口

| 変えるもの                                                                           | 入口                                                         | 確かめ方                                                                                                                    |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| レシピ（登録、修正、作った感想）                                                     | Claude Duet の会話から Supabase に書く。リポジトリは通らない | 保存の前に中身を見せ、OK をもらう（[登録の流れ](../specs/overview.md#登録の流れ)）。コードのレビューは要らない              |
| アプリ（コード、データベースの形、仕様書や決定記録などの文書、検査やレビューの設定） | `app-change` ラベルを付けた PR                               | 自動の検査と AI のレビュー。SilMo さんの OK が要る変更（[OK が要る変更の当てはめ](#ok-が要る変更の当てはめ)）は、その OK も |

- レシピのデータを migration や PR で入れない

## ブランチ

共通の [ブランチ（FLOW-03）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md#flow-03) のとおり。データベースの形を変える `db` も使う。

## コミット

共通の [コミット（FLOW-04〜FLOW-06）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md#flow-04) のとおり。このリポジトリでは、作者が違うコミットを Vercel がデプロイに載せないことがある（[使っているサービス](../operations/environments.md#使っているサービス)）。

## PR の流れ

共通の [PR の流れ（FLOW-07〜FLOW-10）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md#flow-07) のとおり。PR は [PR のひな形](../../.github/pull_request_template.md) で書き、`app-change` ラベルを付けて下書きを外す。自動の検査は [品質の決まり](quality.md#自動の検査)、AI レビューの作りは [AI レビュー](review.md) にある。

## マージの条件

共通の [マージの条件（FLOW-11）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md#flow-11) のとおり。SilMo さんの OK が要るかは、共通の [OK が要る変更（APV-01〜APV-08）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#ok-required) に、下の [当てはめ](#ok-が要る変更の当てはめ) を合わせて判断する。当たらない変更とマージのあとは、共通の [APV-09](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#apv-09) のとおり。

## OK が要る変更の当てはめ

共通の [OK が要る変更（APV-01〜APV-08）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#ok-required) が、このリポジトリでどれに当たるか。読み方は共通の [各リポジトリが書くこと（APV-13）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#apv-13) のとおり（足すものだけで、ゆるめられない）。

ファイルの場所と部品の版で決まるものは、[担当と OK の一覧](../../.github/ai-review-rules.yml) が正本で、AI レビューが機械で判定する。画面を描く部品、migration、依存の定義と lock、CI と検査の設定、守りが書いてある仕様書などが当たる。ここには、ファイルの場所で決まらないものだけを書く。

- **PR のひな形の OK の欄:** [PR のひな形](../../.github/pull_request_template.md) の「SilMo さんの OK」の欄を変える変更
- **検査の強さと対象:** 一覧に書いたファイルのほかでも、検査の強さや対象を変えるものは当たる。項目どうしは重なってよく、どれかに当たれば OK が要る
- **このリポジトリだけで足す項目:** なし

## 版とリリースノート

FLOW-16 を始めた。main が変わるたびに、[release.yml](../../.github/workflows/release.yml) が版を 1 つ上げ、タグとリリースノートを出す。どこを上げるかは PR の題で決まる。決め方と、うまくいかないときは、共通の [版とリリースノートを自動で出す部品](https://github.com/silmo-yokohama/dev-guideline/blob/v1/release/README.md) にある。

- **番号の正本:** Git のタグ。`package.json` に `version` は書かない
- **PR の題:** `種類: 変えたこと` の形にする。そのままリリースノートになるので、あとで読んで分かる文にする。形が違うと [version.yml](../../.github/workflows/version.yml) の検査で落ちる
- **更新履歴:** 版ごとの更新履歴の画面はない。トップの「更新履歴」は料理の登録と調整の記録なので、版の番号とは関わらない

## 使い終わったブランチ

PR をマージすると、[branches.yml](../../.github/workflows/branches.yml) がそのブランチを消す。消すものと戻し方は、共通の [使い終わったブランチを消す部品](https://github.com/silmo-yokohama/dev-guideline/blob/v1/branches/README.md) にある。

- **残すブランチ:** なし

## データベースの変更

1. [supabase/migrations/](../../supabase/migrations/) に新しいファイルを足す。名前は `年月日時分秒_内容.sql`。適用済みのファイルは書き換えない
2. 今の main の画面を壊さない形（足す変更）にする。列やテーブルを消す、名前を変えるときは、画面を先に直す PR と分ける
3. 同じ PR で [data.md](../specs/data.md) と [ER 図](../../supabase/er-diagram.md) を直す
4. テーブルを足す・消すときは、バックアップの置き場（[環境とサービス](../operations/environments.md#使っているサービス)）の `sql/backup.sql`、`scripts/save.py`、`scripts/restore.sh` も直す。直さないと、次のバックアップが止まる
5. マージの条件がそろったら、マージの前に Claude がコネクタで Supabase に適用し、Supabase から作る型の定義を作り直して同じ PR に足す。検査と AI レビューがもう一度通ってからマージする

## 部品の更新

Dependabot（[設定](../../.github/dependabot.yml)）が毎週、npm の部品と GitHub Actions の更新を PR で出す。`app-change` ラベルが付いて出る。扱いは共通の [部品の更新の PR（FLOW-12、FLOW-13）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md#flow-12) と [PR に書くこと（APV-10〜APV-12）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#apv-10) のとおり。

dev-guideline は、Dependabot に任せず手の PR で上げる。コミットの SHA で指していて、上げ方は共通の [DEP-01](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/supply-chain.md#dep-01) のとおり。[版とリリースノート](#版とリリースノート) の 2 つと、[使い終わったブランチ](#使い終わったブランチ) の 1 つのワークフローで呼ぶ Actions の部品も dev-guideline にあるので、同じ PR で同じ SHA に上げる。`textlint` で始まる部品は、ほかの部品と同じく Dependabot が出し、1 つの PR にまとまる。使える版は dev-guideline が決めている（`peerDependencies`）。合わない版の PR は、dev-guideline がその版に上がるまでマージしない。

秘密の鍵の検査で使う gitleaks も、共通の [DEP-01](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/supply-chain.md#dep-01) のとおり手の PR で上げる。[ci.yml](../../.github/workflows/ci.yml) が本体をじかに落とすので、Dependabot からは見えないため。出てから 7 日たった版を選び、`GITLEAKS_VERSION` と `GITLEAKS_SHA256` を一緒に変える。SHA-256 は、公式のリリースの `checksums.txt` にある `linux_x64.tar.gz` の値を使う。

### 大きい版上げを止めている部品

次の部品は、大きい版上げ（メジャー）の PR が出ないように [Dependabot の設定](../../.github/dependabot.yml) で止めている。小さい版上げは今までどおり出る。戻す条件がそろったら、設定から外し、この表からも消す。理由は [決定記録 0009](../decisions/ops/0009-hold-major-updates.md) にある。

| 部品          | 止めている理由                                                                    | 戻す条件                                       |
| ------------- | --------------------------------------------------------------------------------- | ---------------------------------------------- |
| `typescript`  | lint で使う typescript-eslint が TypeScript 7 に対応しておらず、lint が止まる     | typescript-eslint が TypeScript 7 に対応する   |
| `eslint`      | eslint-config-next が使う plugin の 3 つ（react、import、jsx-a11y）が 10 に未対応 | その 3 つが ESLint 10 に対応する               |
| `@types/node` | 型は動かす Node の版（`.nvmrc`）に合わせる                                        | アプリを新しい Node に上げるとき、一緒に上げる |

## 本番と運用

マージのあとの本番の確かめ方、戻し方、最初に一度だけする設定は [運用の手順](../operations/runbook.md) にある。
