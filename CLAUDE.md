# recipe-book

自分用のレシピのノート。AI との会話でレシピを取り込み、このリポジトリに JSON で貯め、Next.js の画面（Vercel）で見る。

@AGENTS.md

## 計画と経緯

- 計画: `C:\Users\silmo\life\ideas\ideas\2026-11-22_recipe-manager-app\plan.md`（目的、決まり、ロードマップ。作業の前に読む）
- 深掘り: 同じフォルダの `deep.md`
- 経緯の全文: 同じフォルダの `discussion.md`

## 今の段階

計画の段階 1（置き場所を作る）が済み、段階 2（実機で確かめる）に入るところ（2026-12-01 時点）。

- 済み: リポジトリの作成、確認用の画面、検索に出さない設定、Vercel とのつながり
- 画面の URL: https://recipe-book-seven-orcin.vercel.app/
- Vercel のプロジェクトは自分が画面から Import した（Claude の Vercel コネクタにはプロジェクトを作る権限がない。読むことはできる）
- 段階 2 の途中経過（5 項目のうち 4 つが済み）:
  - 保存、作者の名義、Vercel への反映、画像の保存と表示は合格
  - Muse の作業用マシンからは git が使えない（SSH は中継サーバーで切られ、HTTPS の git は Secure Vault の代理値と形が合わない）。保存は GitHub の API で行う。認証は、このリポジトリだけに効くアクセストークン（fine-grained、Contents の読み書きだけ、期限なし）を Muse の Secure Vault に入れてある
  - API で作ったコミットの作者は、自動で自分の GitHub アカウント（noreply のアドレス）になる
  - 頼んだ内容と違っていた点が 2 つあった（文の言葉が違う、画像に頼んでいないねぎとごまが載った）。本番の決まりに、保存の前の見直しを入れる
  - 複数のファイル（文字と画像）を 1 つのコミットで保存できた（blob → tree → commit → 参照を進める API）。約 51 秒
  - Muse はリポジトリの中身を API でまとめて取ってきて読める。Muse のマシンには Node.js 24、npm、Python 3.12 がある。外からパッケージを取ってこられるかは未確認なので、検証スクリプトは外のパッケージに頼らない Node.js の 1 本にする
  - 画像 1 枚の利用枠は、無料の週間枠の 1% 以内
  - 動画の読み取りは 5 本中 3 本まで（`docs/muse/2026-12-01_report-07_reading-progress.md`）。YouTube は Gemini API で読める（音声の部分は逐語ではなく、聞いてまとめた文）。Instagram はキャプションにレシピがあれば読めるが、画面の文字や音声だけのリールはログインなしでは読めない。この扱いが未決
  - 残り: Instagram 3 本目、YouTube 2 本目、キャプションにレシピがないリールの扱いの決定
- Muse とのやり取りは `docs/muse/` に日付順で置いてある。最新の依頼文は `2026-12-01_request-06_read-videos.md`
- この PC の Git Bash では `TZ=Asia/Tokyo` が効かず、世界標準時が返る。日本時間の日付は `TZ=JST-9 date +%F` で取る

- 画面は確認用の 1 ページだけ（`src/app/page.tsx`）。`verification/` の文字のファイルと、`public/verification/` の画像を表示する
- 確認が済んだら、テスト用の中身は一覧を見せて OK をもらってから消し、画面を本物に置き換える
- Muse とのやり取りの記録は `docs/muse/` に置く

## 決まり

- 契約中のサブスクの料金以外でお金がかかるものは使わない（従量課金の API、有料のプラン、課金アカウント）
- 画面は見るだけ。書き込みは AI との会話から、このリポジトリへの保存で行う
- 誰でも開けるが、検索には出さない（`layout.tsx` の `robots` と `next.config.ts` のヘッダー）
- コミットメッセージは日本語の 1 行（ideas リポジトリと同じ）。共同作者の行は付けない
- main に push すると Vercel が自動で作り直す。Hobby プランは、コミットの作者が自分の GitHub アカウントでないと載らないことがある
