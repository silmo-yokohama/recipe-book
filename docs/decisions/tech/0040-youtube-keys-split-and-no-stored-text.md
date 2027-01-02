---
状態: 決定
日付: 2026-12-20
変えた記録: 0039
---

# 0040. 動画を読むキーを Gemini 用と YouTube 用の 2 本に分け、YouTube から取った文は残さない

## 背景

[0039](0039-youtube-reading-via-free-key.md) では、課金を設定しない Google のプロジェクトのキー 1 本（`GOOGLE_FREE_API_KEY`）で、YouTube Data API と Gemini の両方を呼ぶと決めた。また、手順書では、YouTube Data API から取った概要欄とコメントの原文を `recipe_sources` に残すことにしていた。

2026-12-20 に SilMo さんがキーを作ったところ、Google Cloud のコンソールでは請求先アカウントなしのプロジェクトを作れず、Google AI Studio から課金のないプロジェクトごと Gemini のキーを作った。このキーはサービスアカウントに結び付く作りで、使える API に YouTube Data API を足せなかった。

同じ日に、YouTube API の開発者ポリシー（III.E.4.d）では、認証なしで取れるデータ（公開の動画の概要欄やコメント）を 30 日を超えて取っておけず、それより前に消すか取り直すことになっていると分かった。

## 決定

- キーを 2 本に分ける。Gemini は Google AI Studio で作ったキーを Edge Function の秘密 `GEMINI_TRANSCRIPT_API_KEY` に、YouTube Data API は同じ課金のないプロジェクトで作り YouTube Data API だけに制限したキーを `YOUTUBE_API_KEY` に置く。どちらかが入っていなければ、その名前を挙げて止める
- YouTube Data API から取った概要欄とコメントの文は、`recipe_sources` にも会話の外の記録にも残さない。残すのは出典の URL と、Gemini の聞き取りだけにする。練り直すときに原文が要れば、出典の URL からもう一度読む
- 秘密の名前は、使い道が名前で分かるようにする。画像生成の前払いのキーは `GEMINI_API_KEY` から `GEMINI_IMAGE_API_KEY` に、文字おこしの無料のキーは `GOOGLE_FREE_API_KEY` から `GEMINI_TRANSCRIPT_API_KEY` に改める。YouTube は `YOUTUBE_API_KEY` のまま。Gemini のキーが 2 本になり、もとの名前ではどちらが何に使うキーか分からなかった
- `recipe_sources` の表の説明から、YouTube の概要欄にしか使わない `from: description` を外す

## ほかの案

- **1 本のキーのまま両方を呼ぶ:** 作って入れる手間は半分になるが、AI Studio で作る Gemini のキーには YouTube Data API を足せなかった
- **Gemini にページを読ませて概要欄を取る:** キーは 1 本で済むが、概要欄が Gemini の書き写しになり、分量の写し間違いに気づけない。概要欄を原文で取る 0039 の決まりと合わない
- **YouTube から取った文を 30 日ごとに取り直す:** 原文を手元に置けるが、取り直しの仕組みが要る。練り直しで原文が要ることは少なく、そのときに読み直せば足りる

## 影響

- 画像生成のキーは、SilMo さんが新しい名前 `GEMINI_IMAGE_API_KEY` で入れ直してから、写真の Edge Function を出し直す。順番が逆になると、その間は写真を描けない

- SilMo さんが、2 本目のキーを作って入れる手間が 1 回増える
- これまで YouTube から取った文を `recipe_sources` に残したレシピはない（2026-12-20 に確かめた）ので、消すものはない
- 手順は [動画から取り込む](../../operations/runbook.md#動画から取り込む)、仕組みは [動画を読む](../../specs/data.md#動画を読む) にある
