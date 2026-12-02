# レシピのデータの形（下書き）

- 書いた日: 2026-12-02
- 状態: 下書き。まだ決まっていない。段階 3 でここを固め、検証スクリプトと指示書をこれに合わせて作る
- もとにしたもの: 計画（`plan.md`）の「貯める」の決まり、実機で読んだ 3 本（`verification/read-01.md`〜`read-03.md`）

## 置き場所

| もの | 場所 |
|---|---|
| レシピ | `recipes/<ID>.json`（1 レシピ 1 ファイル） |
| 写真 | `public/recipe-images/<ID>.jpg` |
| 食材の一覧 | `data/foods.json` |
| 単位の一覧 | `data/units.json` |

- ID は `登録日-短い文字列`（例: `20261202-k7m2`）。料理名から作らない。あとから変えない
- 保存するのは 2 人分だけ。人数はファイルに書かない（ほかの人数は画面が掛け算する）

## 1 つのレシピ（例）

Instagram の「ネギと鶏の旨塩煮」（`read-03.md`）を、何も変えずに保存した場合の例。

```json
{
  "schemaVersion": 1,
  "id": "20261202-k7m2",
  "kind": "base",
  "derivedFrom": null,
  "origin": "import",
  "title": "ネギと鶏の旨塩煮",
  "createdAt": "2026-12-02",
  "updatedAt": "2026-12-02",

  "source": {
    "url": "https://www.instagram.com/reel/DgTZT-lz5I4/",
    "site": "instagram",
    "author": "たけと｜やる気ゼロ飯",
    "servings": null,
    "texts": [
      { "from": "caption", "text": "（キャプションの全文をそのまま入れる）" },
      { "from": "comment", "by": "author", "text": "（レシピの中身に触れたコメントをそのまま入れる）" }
    ]
  },

  "phases": [
    {
      "name": "焼く",
      "ingredients": [
        { "no": 1, "foodId": "chicken-thigh", "name": "鶏もも肉", "amount": 1, "unit": "枚", "note": "一口大に切る", "sourceText": "鶏もも肉 1枚" },
        { "no": 2, "foodId": "naganegi", "name": "長ネギ", "amount": 1, "unit": "本", "note": "切る", "sourceText": "長ネギ 1本" }
      ],
      "steps": [
        "{1:name}をフライパンに入れ、8 割火を通す",
        "{2:name}を入れ、焼き色がつくまで炒める"
      ]
    },
    {
      "name": "煮る",
      "ingredients": [
        { "no": 3, "foodId": "water", "name": "水", "amount": 250, "unit": "ml", "note": null, "sourceText": "水 250ml" },
        { "no": 4, "foodId": "cooking-sake", "name": "料理酒", "amount": 1, "unit": "大さじ", "note": null, "sourceText": "料理酒 大さじ1" },
        { "no": 5, "foodId": "mirin", "name": "みりん", "amount": 1, "unit": "大さじ", "note": null, "sourceText": "みりん 大さじ1" },
        { "no": 6, "foodId": "hondashi", "name": "本だし", "amount": 1, "unit": "大さじ", "note": null, "sourceText": "本だし 大さじ1" },
        { "no": 7, "foodId": "salt", "name": "塩", "amount": null, "unit": "適量", "note": null, "sourceText": "塩 適量" }
      ],
      "steps": [
        "{3}、{4}、{5}、{6}、{7}を全て入れ、5 分ほど煮込む"
      ]
    },
    {
      "name": "仕上げ",
      "ingredients": [
        { "no": 8, "foodId": "shichimi", "name": "七味唐辛子", "amount": null, "unit": "適量", "note": "元の材料の一覧にはなく、手順に出てくる", "sourceText": "最後に七味唐辛子をかけたら完成" }
      ],
      "steps": [
        "{8:name}をかけたら完成"
      ]
    }
  ],

  "aiNotes": [],
  "taste": "（どんな味で、どんなときに向くかを 1〜2 文で）",

  "history": {
    "readFrom": ["caption"],
    "unreadable": ["動画の画面の文字と音声は確認していない"],
    "convertedFromServings": null,
    "changes": [],
    "memo": "元の人数の記載がない。鶏もも肉 1 枚なので、そのまま 2 人分として扱った"
  },

  "nutrition": {
    "perServing": {},
    "summary": "（栄養面の特性。500 文字以内）"
  },

  "feedback": [],
  "photo": null,

  "search": {
    "mainFoods": ["chicken-thigh", "naganegi"],
    "genre": null,
    "moods": [],
    "favorite": false
  }
}
```

## 項目の説明

### 全体

| 項目 | 中身 |
|---|---|
| `schemaVersion` | データの形の版。形を変えるときは番号を上げ、全ファイルを一括で直す |
| `kind` | `base`（一覧に出る）か `derived`（ベースの中に畳む）。派生も全文で持つ |
| `derivedFrom` | 派生のとき、ベースの ID |
| `origin` | `import`（動画やサイトから練って保存）か `original`（ゼロからの相談） |

### 出典と元の文章（`source`）

| 項目 | 中身 |
|---|---|
| `url` | 追跡用のおまけ（`?si=…`、`?gwpx=…` など）を取り除いた URL。同じ出典の 2 度目の登録を、検証スクリプトがここで見つける |
| `servings` | 元の人数。書いていなければ `null` |
| `texts` | 元の文章をそのまま入れる。変えない。画面にも出す。`from` は `caption`（キャプション）、`description`（概要欄）、`comment`（コメント）、`audio`（音声の聞き取り）、`page`（レシピサイト）、`pasted`（貼り付けた文章） |

- `audio` は一字一句の書き起こしではなく、AI が聞いてまとめた文。画面では「聞き取り」と出す
- コメントは `by` で `author`（投稿者本人）と `other`（ほかの人）を分ける。ほかの人のアカウント名は持たない

### 本文（`phases`）

会話で練って決めた、最終の材料と手順。料理に合わせたフェーズ（下味、焼く、など）で区切り、フェーズごとに材料と手順を持つ。

| 項目 | 中身 |
|---|---|
| `no` | レシピの中での材料の番号。レシピ全体で 1 から振る |
| `foodId` | 食材の一覧の ID。探すために使う |
| `name` | 画面に出す名前 |
| `amount`、`unit` | 分量。`unit` は単位の一覧にあるものだけ。少々、適量、ひとつまみは `amount` を `null` にし、掛け算しない |
| `note` | 切り方や下ごしらえなどの備考 |
| `sourceText` | 元の書き方。元にない材料を足したときは `null` |

手順の文からは、材料を番号で指す。

- `{3}`: 画面が「水 250ml」のように名前と分量を差し込む
- `{3:name}`: 名前だけを差し込む（「半量を加える」のような文のため）

### そのほか

| 項目 | 中身 |
|---|---|
| `aiNotes` | 元にない時間や火加減の目安、コツ。本文とは別の枠に出す |
| `taste` | 味の総評（仮） |
| `history.changes` | 元から変えた点。1 件ごとに「何を」「なぜ」を持つ。例: `{ "what": "本だしを大さじ 1 から小さじ 2 に減らした", "why": "塩分を控えたい" }` |
| `history.convertedFromServings` | 何人分から 2 人分に換算したか。換算していなければ `null` |
| `nutrition.perServing` | 1 人分あたりの AI の概算。栄養素の一覧は画面設計のときに決める |
| `feedback` | 作ったあとの改善点。`{ "date": "…", "text": "…" }` の並び |
| `photo` | 写真のファイル名。なければ `null` |
| `search` | 探すための目印。ジャンルと気分の言葉の一覧は画面設計のときに決める。`favorite` は仮 |

## まだ決めていないこと

- 範囲のある分量（「20〜25g」）の持ち方。案: `amount` に小さいほう、`amountMax` に大きいほう
- 分数（「大さじ 1/3」）の持ち方。案: 小数で持ち、画面が分数に直して出す
- コメントの補足を `texts` に入れる形でよいか。Muse への依頼 7 の結果を見て決める
- 練る前の姿（AI が読んだ直後の材料と手順）を、形を整えて別に持つか。今の案は、元の文章（`texts`）と変えた点（`history.changes`）だけを持つ
- あとから「修正して」と頼んだとき、取り込みのときに練ったレシピを上書きするか、派生にするか
