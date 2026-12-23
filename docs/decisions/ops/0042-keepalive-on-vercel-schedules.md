---
状態: 決定
日付: 2026-12-23
変えた記録: 0001
---

# 0042. Supabase を止めないための毎日の読み出しを、GitHub Actions から Vercel に移す

## 背景

Supabase の無料プランは、1 週間ほどデータベースへのアクセスが少ないと止まる。[0001](../tech/0001-supabase-and-static-pages.md) で、GitHub Actions の決まった時刻の実行から毎日 1 回読みに行くと決めた。

2026 年 12 月 23 日に、このリポジトリを公開に切り替えた。公開リポジトリでは、[60 日動きがないと決まった時刻の実行が自動で止まる](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)。アプリをしばらく直さない時期があると、読み出しが止まり、続けて Supabase も止まる。SilMo さんから、止まらないようにすることの OK をもらった。やり方は作業した AI が選んだ。

## 決定

- 毎日の読み出しを、Vercel の決まった時刻の実行（Schedules）に移す。GitHub Actions のワークフローは消す
- 呼ばれるのは、レシピを 1 件読むだけの関数にする。Vercel の実行だけが呼べる種類にし、外から開ける住所を作らない
- Vercel が用意する部品（`@vercel/schedules`）は足さない。呼ばれたら読むだけで、実行の中身を見分ける要がないため

## ほかの案

- **ワークフローが毎回、自分を有効にし直す:** 1 行で済む。ただ、これで 60 日を数え直すかを、GitHub の文書では確かめられなかった。ワークフローには、Actions を書き換える権限も足すことになる。同じ手を使う部品（keepalive-workflow）のリポジトリは、写しの説明によると、規約違反として GitHub が止めている
- **決まった時刻に空のコミットを積む:** 確実に動きになるが、main への直接の push になり、共通の [FLOW-01](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/workflow.md#flow-01) に反する
- **Supabase の中から自分を読む:** データベースの形が変わる。自分から自分への読み出しが、利用者のアクセスと数えられるかも分からない
- **Vercel の Cron Jobs を使う:** 長く使われている機能だが、Vercel は Schedules への移行を勧めている。呼ぶ先が誰でも開ける住所になるので、合い言葉の管理も要る

## 結果

- リポジトリに動きがなくても読み出しが続く。お金はかからない（Hobby は月 5,000 回まで無料）
- 接続先と公開用の鍵を GitHub の変数に写さなくてよくなり、`src/data/supabase.ts` の 1 か所だけになる
- Schedules はベータの機能なので、書き方の変わることがある。読み出しが止まっても、Supabase が止まる 1 週間ほど前にメールが届くので、気づいて直せる
- 静的なページだけだったアプリに、サーバーで動く関数が 1 つ増える
