# 文書の地図

このリポジトリの文書は、ここに並べたものが正本。置き場所の意味と書き方の決まりは、共通の [文書と決定記録の決まり](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/docs.md#文書の置き方) にある。

ほかの開発リポジトリを始めるときは、この置き方をそのまま写さず、共通の [新しいプロジェクトのひな形](https://github.com/silmo-yokohama/ai-review/blob/v1/templates/project/README.md) から始める。このリポジトリは、そのひな形を埋めた例として読む。

## 一覧

| 置き場所                              | このリポジトリでの中身                                                    |
| ------------------------------------- | ------------------------------------------------------------------------- |
| [specs/](specs/)                      | 目的と全体の構成、画面、データ、コードの作り                              |
| [roadmap.md](roadmap.md)              | 作る順番、確かめること、未決のこと                                        |
| [development/](development/)          | 変更の進め方、品質の決まり、作業する AI の決まり、AI レビューの設定と前提 |
| [operations/](operations/)            | 環境とサービス、鍵の置き場所、運用の手順                                  |
| [decisions/](decisions/README.md)     | 決定記録。仕様、技術、運用、開発の進め方、AI レビューの分野に分ける       |
| [archive/](archive/README.md)         | 作り直す前の設計案など、今の仕様ではない当時の記録                        |
| [../supabase/](../supabase/README.md) | データベースの migration と ER 図。migration は足すだけで、書き換えない   |

## 仕様書の決まり

共通の [仕様書の決まり](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/docs.md#仕様書の決まり) のとおり。

## コードと文書の行き来

共通の [コードと文書の行き来](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/docs.md#コードと文書の行き来) のとおり。コードのファイルの先頭には、`// 仕様: docs/specs/data.md#材料と手順の形` のように書く。このリポジトリの検査の作りは次のとおり。

- `npm run check:docs` が、文書の中のリンクと、コードの `仕様:` の行が指す先が実在するかを確かめる。PR ごとに自動で回る。見るファイルは git と同じで、`.gitignore` にあるものは見ない。`docs/archive/` も見ない。あわせて、決定記録の置き場所、フロントマター、一覧が食い違っていないかも確かめる（[決定記録の決まり](decisions/README.md#決まり)）
- 検査が見るリンクは、インラインの形（題付きと `<>` で囲んだ先を含む）と参照の形の定義。脚注の定義（`[^1]:`）はリンクとして数えない。`/` で始まるリンクはリポジトリの根から解く。道筋に括弧を含むリンクは使わない
