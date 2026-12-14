# 変更の進め方

## 2つの入口

| 変えるもの                                                                           | 入口                                                         | 確かめ方                                                                                                       |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| レシピ（登録、修正、作った感想）                                                     | Claude Duet の会話から Supabase に書く。リポジトリは通らない | 保存の前に中身を見せ、OK をもらう（[登録の流れ](../specs/overview.md#登録の流れ)）。コードのレビューは要らない |
| アプリ（コード、データベースの形、仕様書や決定記録などの文書、検査やレビューの設定） | `app-change` ラベルを付けた PR                               | 自動の検査と AI のレビュー。SilMo さんの OK が要る変更（[マージの条件](#マージの条件)）は、その OK も          |

- レシピのデータを migration や PR で入れない
- アプリの変更は、文書だけの変更も含めて、すべて PR を通す。main に直接 push しない

## ブランチ

- main から切る。名前は `種類/内容`（英小文字とハイフン）。種類は `feat`（機能）、`fix`（直し）、`docs`（文書）、`db`（データベースの形）、`chore`（設定や道具）
- 1 つの PR には 1 つのまとまった変更だけを入れる

## コミット

- メッセージは日本語。1 行目に題を書き、空行のあとに、そのコミットでの修正内容の概要を箇条書きで書く。あとからコミットをさかのぼるときや、PR を確かめるときに、コードを読まなくても何を直したかがわかるようにするため
- 共同作者の行は付けない
- 作者は SilMo さんの GitHub アカウントにする。作者が違うと Vercel にデプロイが載らないことがある（[使っているサービス](../operations/environments.md#使っているサービス)）

## PR の流れ

1. 作業中は下書き（Draft）の PR にしておく。下書きのあいだは AI レビューが動かず、サブスクの利用量を使わない
2. 仕上がったら、[PR のひな形](../../.github/pull_request_template.md) を埋め、`app-change` ラベルを付けて下書きを外す。AI レビューは、ラベルの付いた PR の下書きを外したときに始まる
3. 自動の検査（[品質の決まり](quality.md#自動の検査)）と AI レビュー（[AI レビューの作りと設定](review.md)）が動く。AI レビューは、指摘を行へのコメントにし、`## レビュー結果` で始まる本文に「マージ可」か「マージ不可」を書く
4. 指摘は、妥当かどうかを確かめてから扱う。受け方は [作業する AI の決まり](ai-conduct.md#ai-レビューの指摘を受けたとき) にある。妥当なクリティカルの指摘は必ず直す。妥当な警告は直すか、直さない理由を PR の本文の「受け入れる警告」に書いて SilMo さんに受け入れてよいかを聞く。提案はマージを止めない。push すると、自動の検査と AI レビューがやり直しになる
5. マージの条件がそろったら、squash でマージする。main のコミットは、題を「PR のタイトル (#番号)」にし、本文に PR のコミットの題を箇条書きで並べる。GitHub の既定のメッセージはこの形にならないので、マージするときに書き直す。API でマージするときは、題を `commit_title` に、本文を `commit_message` に入れる（`gh api -X PUT repos/{owner}/{name}/pulls/{番号}/merge -f merge_method=squash -f sha={head の sha} -f commit_title='{題}' -F commit_message=@{本文のファイル}`）。画面でマージするときは、確定の前に題と本文を書き直す。PR のタイトルは日本語の 1 行にしておく

### マージの条件

次の全部がそろったら、作業する AI がマージしてよい。

- 自動の検査が全部合格している
- 最新のコミットに対する AI レビューがあり、結果が「マージ可」
- 「受け入れる警告」に書いた警告は、SilMo さんが受け入れてよいと言っている
- 仕様が変わる変更は、同じ PR で仕様書を直している。[書く基準](../decisions/README.md#書く基準) に当たる決定があれば決定記録がある
- 次の変更は、SilMo さんがマージに OK を出している。画面が変わるときは、Vercel のプレビューを SilMo さんがスマホで見て OK を出している
  - 仕様、機能、画面の見た目や使い勝手が変わる変更。画面を描く部品（`next`、`react`、`react-dom`、`tailwindcss` と `@tailwindcss/` で始まる部品）の大きい版上げも、画面が変わる変更として扱う
  - データベースの形を変える変更（`supabase/migrations/` を足す、書き換える、消す PR。RLS、権限、関数を含む）
  - お金がかかるようになる変更、新しい外部のサービスを使い始める変更、利用規約への同意が要る変更
  - npm の部品を足す、消す変更と、Dependabot のコミットのほかで `package.json` の依存（`dependencies`、`devDependencies`、`overrides`）、`package-lock.json`、`.npmrc` を変える変更。Dependabot のコミットのほかで `.github/workflows/` の `uses:` の参照先（Actions の版や SHA、AI レビューの呼び出し先）を変える変更も含む
  - 安全を弱める変更。たとえば、自動の検査や AI レビューを外す、止める、ゆるめる（観点を減らす、通る基準を下げる、対象から外すファイルを増やす）。GitHub Actions の権限（`permissions`）や秘密の値を使える範囲を広げる。作者が GitHub 公式でも silmo-yokohama でもない Actions を新しく使う。`next.config.ts` で、応答のヘッダーをゆるめる、既定の守りを外す設定を足す（画像を取ってよい先を広げる、SVG を許す、ソースマップを公開する、`env` で値を画面の JS に埋め込むなど）。`docs/specs/architecture.md` と [安全の前提](review-context.md#安全の前提) にある守りをゆるめる設計の変更（外から来る文や SVG をそのまま HTML に出す、読み出しの層での確かめを外す、画面から Supabase につなぐ範囲を広げるなど）。部品の取り込みの守り（Dependabot の `cooldown`、`--ignore-scripts`、`.npmrc` の `save-exact`、外の作者の Actions の SHA 固定、`persist-credentials: false`）をゆるめる、外す。AI レビューに渡す道具を広げる。ワークフローのきっかけを変える。鍵や個人的なことを守る決まりをゆるめる
  - 作業する AI が SilMo さんを通さずに main に入れられる範囲を広げる変更。マージの条件とこの一覧を変える変更、main に直接 push しない決まりをゆるめる変更、Dependabot の PR の見分け方や PR のひな形の「SilMo さんの OK」欄を変える変更、[AI レビューへの案内](../../.github/ai-review.md) と [判断の基準](review-context.md) で OK が要るかや安全の見分け方をゆるめる変更、AI レビューの呼び出し先の大きい版上げを含む。AI が自分でマージできる範囲を、AI が自分で広げないため
  - SilMo さんが「マージの前に見たい」と言った PR

上の一覧に当たらない変更は、SilMo さんの OK を待たない。たとえば、仕様の変わらないバグの直しやコードの作りの直し（リファクタ。機能や画面の変わらない設計の変更で、`docs/specs/architecture.md` を直すものを含む）、テストだけを足す変更、文書の直し（上の一覧に当たらない、開発の決まりの言葉や手順の直しを含む）、強さが変わらないか、きびしくなる検査の設定の直し、Dependabot が出す npm の部品の版上げ（大きい版上げも、画面を描く部品のほかのもの）、Dependabot が出す GitHub Actions の版上げ（AI レビューの呼び出し先の大きい版上げのほか）。一覧に当たるか迷ったら OK を待つ。OK が要るかどうかと理由は PR の本文の「SilMo さんの OK」に書き、AI レビューでも確かめる。OK の頼み方は [作業する AI の決まり](ai-conduct.md#silmo-さんに-ok-を頼むとき) にある。Dependabot の PR は [部品の更新](#部品の更新) を見る。マージしたら、どの PR をマージしたかを SilMo さんに一行で伝える。

今の GitHub のプラン（[使っているサービス](../operations/environments.md#使っているサービス)）では、非公開のリポジトリでブランチの保護が使えないので、GitHub はこの条件を強制しない。マージする人が条件を確かめる（[決定記録 0003](../decisions/review/0003-pr-and-ai-review.md)、[0019](../decisions/process/0019-ai-merges-when-ready.md)）。

## データベースの変更

1. [supabase/migrations/](../../supabase/migrations/) に新しいファイルを足す。名前は `年月日時分秒_内容.sql`。適用済みのファイルは書き換えない
2. 今の main の画面を壊さない形（足す変更）にする。列やテーブルを消す、名前を変えるときは、画面を先に直す PR と分ける
3. 同じ PR で [data.md](../specs/data.md) と [ER 図](../../supabase/er-diagram.md) を直す
4. マージの条件がそろったら、マージの前に Claude がコネクタで Supabase に適用し、Supabase から作る型の定義を作り直して同じ PR に足す。検査と AI レビューがもう一度通ってからマージする

## 部品の更新

Dependabot が毎週、npm の部品と GitHub Actions の更新を PR で出す。出たばかりの版は 7 日待ってから出す。`app-change` ラベルが付いて出るので、ふつうの PR と同じ流れで検査とレビューを通す。Dependabot の PR は、作った人が `dependabot[bot]` で、`dependencies` ラベルが付いていて、コミットがすべて Dependabot のもの（作者が `dependabot[bot]`、コミットした人が GitHub の `web-flow`、署名が Verified）を言う。AI レビューは、PR のコミットの一覧（`pulls/{番号}/commits`）の `author.login`、`committer.login`、`commit.verification.verified` で確かめる。本文に「SilMo さんの OK」の欄はないので、OK が要るかは、変わったファイルと上がる版から [マージの条件](#マージの条件) に当てはめる。変わったファイルが `package.json` と `package-lock.json`、または `.github/workflows/` だけでも、大きい版上げで OK を待つものがある。どれが当たるかはマージの条件にある。AI レビューの確かめ方は [AI レビューへの案内](../../.github/ai-review.md) にある。Dependabot のほかの人が、コミットを足す、rebase する、ぶつかりを直して force push するなど、ブランチに手で push したら、ふつうの PR として本文に「SilMo さんの OK」の欄を書く。ブランチを最新にするときは、画面の「Update branch」ではなく、PR に `@dependabot rebase` とコメントして Dependabot に作り直させる。ほかの人が push したあとは `@dependabot rebase` が断られるので、`@dependabot recreate` で作り直させる。作り直したあとのコミットがすべて Dependabot のものなら、また Dependabot の PR として扱う。`recreate` は手で入れた変更を上書きするので、残したい手の変更があるときは使わず、ふつうの PR のまま扱う。Dependabot が自分で push したとき（ほかの PR とぶつかって作り直したとき、まとめた PR に新しい版を足したとき、`@dependabot rebase` や `@dependabot recreate` で作り直させたとき）はレビューし直さない。中身が変わることもあり、マージの条件は最新のコミットへのレビューなので、マージの前に `app-change` ラベルを外して付け直す。レビューが始まっていないときも同じ。

マージしない更新の PR は、理由をコメントに書いてから閉じる。

### 大きい版上げを止めている部品

次の部品は、大きい版上げ（メジャー）の PR が出ないように [Dependabot の設定](../../.github/dependabot.yml) で止めている。小さい版上げは今までどおり出る。戻す条件がそろったら、設定から外し、この表からも消す。理由は [決定記録 0009](../decisions/ops/0009-hold-major-updates.md) にある。

| 部品          | 止めている理由                                                                    | 戻す条件                                       |
| ------------- | --------------------------------------------------------------------------------- | ---------------------------------------------- |
| `typescript`  | lint で使う typescript-eslint が TypeScript 7 に対応しておらず、lint が止まる     | typescript-eslint が TypeScript 7 に対応する   |
| `eslint`      | eslint-config-next が使う plugin の 3 つ（react、import、jsx-a11y）が 10 に未対応 | その 3 つが ESLint 10 に対応する               |
| `@types/node` | 型は動かす Node の版（`.nvmrc`）に合わせる                                        | アプリを新しい Node に上げるとき、一緒に上げる |

## 本番と運用

マージのあとの本番の確かめ方、戻し方、最初に一度だけする設定は [運用の手順](../operations/runbook.md) にある。
