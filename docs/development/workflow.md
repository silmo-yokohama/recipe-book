# 変更の進め方（recipe-book）

このリポジトリだけの進め方。ブランチ、コミット、PR、マージの流れは、共通の [変更の進め方](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/workflow.md) に従う。ここには、技術で違うところと、このリポジトリだけの決まりを書く。

## 変更の入口

| 変えるもの                                                                           | 入口                                                         | 確かめ方                                                                                                                    |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| レシピ（登録、修正、作った感想）                                                     | Claude Duet の会話から Supabase に書く。リポジトリは通らない | 保存の前に中身を見せ、OK をもらう（[登録の流れ](../specs/overview.md#登録の流れ)）。コードのレビューは要らない              |
| アプリ（コード、データベースの形、仕様書や決定記録などの文書、検査やレビューの設定） | `app-change` ラベルを付けた PR                               | 自動の検査と AI のレビュー。SilMo さんの OK が要る変更（[OK が要る変更の当てはめ](#ok-が要る変更の当てはめ)）は、その OK も |

- レシピのデータを migration や PR で入れない

## ブランチ

共通の [ブランチ](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/workflow.md#ブランチ) のとおり。データベースの形を変える `db` も使う。

## コミット

共通の [コミット](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/workflow.md#コミット) のとおり。作者は SilMo さんの GitHub アカウントにする。作者が違うと Vercel にデプロイが載らないことがある（[使っているサービス](../operations/environments.md#使っているサービス)）。

## PR の流れ

共通の [PR の流れ](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/workflow.md#pr-の流れ) のとおり。PR は [PR のひな形](../../.github/pull_request_template.md) で書き、`app-change` ラベルを付けて下書きを外す。自動の検査は [品質の決まり](quality.md#自動の検査)、AI レビューの作りは [AI レビュー](review.md) にある。

## マージの条件

共通の [マージの条件](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/workflow.md#マージの条件) のとおり。SilMo さんの OK が要るかは、共通の [OK が要る変更](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/approval.md#ok-が要る変更) に、下の [当てはめ](#ok-が要る変更の当てはめ) を合わせて判断する。マージしたら、どの PR をマージしたかを SilMo さんに一行で伝える。

## OK が要る変更の当てはめ

共通の [OK が要る変更](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/approval.md#ok-が要る変更) が、このリポジトリでどれに当たるか。読み方は共通の [各リポジトリが書くこと](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/approval.md#各リポジトリが書くこと) のとおり（足すものだけで、ゆるめられない）。

- **画面を描く部品:** `next`、`react`、`react-dom`、`tailwindcss` と `@tailwindcss/` で始まる部品
- **migration:** `supabase/migrations/`
- **依存の定義と lock、取り込みの設定:** `package.json` の依存（`dependencies`、`devDependencies`、`overrides`）、`package-lock.json`、`.npmrc`、[Dependabot の設定](../../.github/dependabot.yml) の `cooldown`
- **CI のワークフローの外の部品の参照先:** `.github/workflows/` の `uses:`
- **CI と AI レビューの設定:** [.gitleaks.toml](../../.gitleaks.toml)、`.github/workflows/` の `on:`、`permissions:`、`persist-credentials`、`npm ci` の `--ignore-scripts`、[ai-review.yml](../../.github/workflows/ai-review.yml) の `extra-allowed-tools`、[PR のひな形](../../.github/pull_request_template.md) の「SilMo さんの OK」の欄
- **アプリの設定:** `next.config.ts`
- **守りが書いてある文書:** [コードの作り](../specs/architecture.md)、[レビューの前提](review-context.md)、[AI レビューへの案内](../../.github/ai-review.md)
- **検査の強さと対象を決める設定:** `package.json` の `scripts`（`check` と、その中の検査の並び）、[eslint.config.mjs](../../eslint.config.mjs)、[tsconfig.json](../../tsconfig.json) の `compilerOptions` と `include`、`exclude`、[vitest.config.mts](../../vitest.config.mts)、[.prettierignore](../../.prettierignore)、[Dependabot の設定](../../.github/dependabot.yml) の全体、`.github/workflows/` のジョブとステップ。この節に書いた設定のほかも、検査の強さや対象を変えるものは当たる。項目どうしは重なってよく、どれかに当たれば OK が要る
- **このリポジトリだけで足す項目:** なし

## データベースの変更

1. [supabase/migrations/](../../supabase/migrations/) に新しいファイルを足す。名前は `年月日時分秒_内容.sql`。適用済みのファイルは書き換えない
2. 今の main の画面を壊さない形（足す変更）にする。列やテーブルを消す、名前を変えるときは、画面を先に直す PR と分ける
3. 同じ PR で [data.md](../specs/data.md) と [ER 図](../../supabase/er-diagram.md) を直す
4. マージの条件がそろったら、マージの前に Claude がコネクタで Supabase に適用し、Supabase から作る型の定義を作り直して同じ PR に足す。検査と AI レビューがもう一度通ってからマージする

## 部品の更新

Dependabot（[設定](../../.github/dependabot.yml)）が毎週、npm の部品と GitHub Actions の更新を PR で出す。`app-change` ラベルが付いて出る。扱いは共通の [部品の更新の PR](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/workflow.md#部品の更新の-pr) と [PR に書くこと](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/approval.md#pr-に書くこと) のとおり。

### 大きい版上げを止めている部品

次の部品は、大きい版上げ（メジャー）の PR が出ないように [Dependabot の設定](../../.github/dependabot.yml) で止めている。小さい版上げは今までどおり出る。戻す条件がそろったら、設定から外し、この表からも消す。理由は [決定記録 0009](../decisions/ops/0009-hold-major-updates.md) にある。

| 部品          | 止めている理由                                                                    | 戻す条件                                       |
| ------------- | --------------------------------------------------------------------------------- | ---------------------------------------------- |
| `typescript`  | lint で使う typescript-eslint が TypeScript 7 に対応しておらず、lint が止まる     | typescript-eslint が TypeScript 7 に対応する   |
| `eslint`      | eslint-config-next が使う plugin の 3 つ（react、import、jsx-a11y）が 10 に未対応 | その 3 つが ESLint 10 に対応する               |
| `@types/node` | 型は動かす Node の版（`.nvmrc`）に合わせる                                        | アプリを新しい Node に上げるとき、一緒に上げる |

## 本番と運用

マージのあとの本番の確かめ方、戻し方、最初に一度だけする設定は [運用の手順](../operations/runbook.md) にある。
