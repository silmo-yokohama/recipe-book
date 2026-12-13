# AI レビュー

アプリの変更の PR は、GitHub Actions で動く Claude Code の公式の Action（[.github/workflows/ai-review.yml](../../.github/workflows/ai-review.yml)）がレビューする。決めた理由は [決定記録 0003](../decisions/0003-pr-and-ai-review.md)、動かす場所を Actions に移した [決定記録 0008](../decisions/0008-ai-review-on-github-actions.md)、きっかけを決めた [決定記録 0011](../decisions/0011-ai-review-on-ready-and-push.md)、担当の回し方を決めた [決定記録 0015](../decisions/0015-review-roles-always-in-parallel.md) にある。

## 作り

レビューの手順は、どのリポジトリでも使い回せる共通の部分と、このリポジトリだけの部分に分けている。

| 部分                     | 置き場所                                               | 中身                                                                   |
| ------------------------ | ------------------------------------------------------ | ---------------------------------------------------------------------- |
| 共通の手順               | [review-prompt.md](review-prompt.md)                   | 指摘のレベル、マージ可かどうか、担当と観点、手順、出力の形             |
| このリポジトリだけの部分 | [.github/ai-review.md](../../.github/ai-review.md)     | 先に読む文書、担当を回すとき、このリポジトリだけの観点、検査のコマンド |
| 前提の資料               | [review-context.md](review-context.md)                 | 技術と版、使う人、安全の前提                                           |
| 動かす設定               | [ai-review.yml](../../.github/workflows/ai-review.yml) | きっかけ、権限、使ってよい道具                                         |

- 共通の手順は、PR のブランチではなく main から読む。PR が自分のレビューの手順を緩められないようにするため。手順を変える PR は、マージしたあとのレビューから効く
- 指摘のレベルとマージの決まりは [review-prompt.md の指摘のレベル](review-prompt.md#指摘のレベル) と [マージ可かどうか](review-prompt.md#マージ可かどうか) にある
- レビューは、`app-change` ラベルが付いた下書きでない PR で、PR を作ったとき、開き直したとき、下書きを外したとき、push したとき、ラベルを付けたときに始まる（[PR の流れ](workflow.md#pr-の流れ)）。同じ PR で新しく始まると、前のレビューは止まり、新しいほうだけが動く。同じコミットをもう一度レビューすることはしない
- 指摘に理由を返しただけで push する直しがないときは、Actions の「AI review」を、PR の番号を渡して手で流す（作業する AI が流す。[作業する AI の決まり](ai-conduct.md#ai-レビューの指摘を受けたとき)）。このときだけは、同じコミットでも、返した理由を読んでレビューし直す。手で流すのは main からで、手順も main のものを使う。ワークフローの中の main に限る検査は、間違えて流したときの止めで、ほかのブランチから手で流した実行にトークンを渡さないのは infra の役割の条件（[トークンの置き場所](#トークンの置き場所)）
- 動くたびに Claude のサブスクの利用量を使う。作業中は下書きにしておき、レビューしてほしいときに下書きを外す
- Dependabot の PR も、Dependabot が付けたラベルで同じように動く。ただし、Dependabot が自分で push したとき（ほかの PR とぶつかって作り直したとき、まとめた PR に新しい版を足したとき）は動かない。push のたびにレビューすると、利用量を使うため。中身が変わることもあり、マージの条件は最新のコミットへのレビューなので、マージの前に `app-change` ラベルを外して付け直す
- AI のレビューは、本文が `## レビュー結果` で始まることで見分ける。GitHub の上では、レビューは `github-actions[bot]` から出たように見える

## トークンの置き場所

Claude のサブスクのトークンは、GitHub の秘密には置かず、AWS の Systems Manager のパラメータストアに 1 つだけ置く。ワークフローは、動くたびに合言葉なしで AWS にログインし（OIDC）、そのパラメータを読む。すべてのリポジトリで同じトークンを使い、入れ替えるときも AWS の 1 か所を直すだけで済む。

ログインの入口と役割は [silmo-yokohama/infra](https://github.com/silmo-yokohama/infra) の Terraform（`terraform/foundation/github-actions.tf`）で作る。役割はそのパラメータを読むことしかできない。どのリポジトリのどの実行から使えるかは infra で決める。このリポジトリから infra に要ることは次の 2 つ。

- PR のイベントで動く実行と、main のブランチで動く実行（手で流したレビュー）から使える
- main 以外のブランチで動く実行（ほかのブランチから手で流したとき、push のイベントなど）からは使えない。ワークフローの if は、そのブランチのワークフローを書き換えれば効かず、守りにならないため。PR のイベントは PR のブランチのワークフローで動くので、書き換えたワークフローはこの条件では止まらない（[権限](#権限) で受け入れている）

今の infra の条件（`sub` でブランチを見る形）では、main で動く実行は、手で流したとき以外（schedule、コメントのイベントなど）もワークフローやイベントで区別できない。そのため、このリポジトリに `id-token: write` を持つワークフローを足すときは、トークンを読めるようになることを確かめる。トークンの置き方と入れ替え方は、infra の `docs/runbooks/claude-code-oauth-token.md` にある。

## 権限

- Action は、Claude の GitHub アプリではなく、このジョブだけの GitHub のトークンで動く。ジョブの権限は、コードを読む、PR に書き込む、検査の結果を読む、AWS にログインする、の 4 つだけで、push はできない
- 使ってよい道具は、ファイルを読む道具、結果の `review.json` を書く `Write`、担当を回す `Agent` と `Task`、`gh api`、読むための `git`、`npm ci` と `npm run test:coverage` に絞っている
- PR を書いた人に書き込みの権限がないとき（Dependabot など）、Action は `npm` を止める。そのときのテストは CI の結果で見る
- `npm run test:coverage` は PR のコードを動かすので、PR のコードからは、このジョブの GitHub のトークン（PR に書き込める）、Claude のトークン、AWS の一時的な鍵（1 時間で切れ、トークンのパラメータを読むことしかできない）が見える。PR を出すのは SilMo さんと作業する AI と Dependabot だけなので、これを受け入れている
- PR の中で `ai-review.yml` 自体を書き換えると、その PR のレビューは書き換えた設定で動く。GitHub の無料プランの非公開リポジトリではこれを止められないので、`.github/` の変更はセキュリティの担当が見る

## 最初に一度だけする設定

SilMo さんが行う。

1. infra の Terraform を apply し、AWS にログインの入口と役割を作る
2. infra の手順書どおりに、`claude setup-token` で出したトークンをパラメータストアに置く。トークンは会話や PR に貼らない
3. GitHub に支払い方法を登録しているときは、Settings > Billing and licensing > Budgets and alerts で、Actions の予算を $0 にし、超えたら止める設定にする。登録していなければ、無料の枠を使い切ると止まるだけで請求はない

ほかのリポジトリで使うときは、`ai-review.yml` と `review-prompt.md` を写し、そのリポジトリに `.github/ai-review.md` を置く。トークンは AWS の同じものを読むので、リポジトリごとの設定は要らない。

## 使用量

- レビューは、SilMo さんのサブスクの使用量から引かれる。担当はサブエージェントで並べて回すので、回す担当の数だけ多く使う。使用量の上乗せ（usage credits）をオンにしていなければ、上限に当たっても止まるだけで請求はない
- GitHub Actions の実行時間も使う。非公開リポジトリの無料の枠は月 2,000 分ほどで、1 回のレビューは 30 分で打ち切る
