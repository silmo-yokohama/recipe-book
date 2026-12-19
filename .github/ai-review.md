# AI レビューへの案内（recipe-book）

AI レビューのまとめ役が、共通の手順のあとに読むファイル。このリポジトリだけの前提と観点を書く。共通の手順と全体の流れは [silmo-yokohama/ai-review](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md)、このリポジトリでの使い方は [docs/development/review.md](../docs/development/review.md) にある。

## 先に読む文書

1. [レビューの前提](../docs/development/review-context.md)。技術と版、使う人、安全の前提。当てはまる指摘かどうかは、ここを基準に判断する
2. [AGENTS.md](../AGENTS.md)
3. このリポジトリの [品質の決まり](../docs/development/quality.md)、[変更の進め方](../docs/development/workflow.md)（OK が要る変更の当てはめを含む）、[コードの作り](../docs/specs/architecture.md)
4. 変わったコードの先頭にある `// 仕様:` の行が指す仕様書

## 担当を回すとき

[担当と OK の一覧](ai-review-rules.yml) の `reviewers` にある。汎用はいつも回す。

## このリポジトリだけの観点

まとめ役が自分で見る。

- 共通の決まりに反しているときの扱いは、共通の手順の「共通の決まりの強さ」のとおり。このリポジトリでは、仕様書は `docs/specs/`、決定記録は `docs/decisions/`、コードの `仕様:` の行は `src/` のファイルの先頭に当てはめる（[DOC-04](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-04)、[DOC-07](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-07)、[DOC-08](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-08)、[DOC-10](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-10)、[DOC-13](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/docs.md#doc-13)）
- PR の本文の「SilMo さんの OK」（共通の [APV-10](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#apv-10)）が、共通の [OK が要る変更（APV-01〜APV-08）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#ok-required) 、このリポジトリの [担当と OK の一覧](ai-review-rules.yml) と [当てはめ](../docs/development/workflow.md#ok-が要る変更の当てはめ) に照らして要るのに「要らない」になっている、または書かれていない（ひな形の「要る／要らない:」のまま、または理由がない）、は警告。[Dependabot の PR（APV-11）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/approval.md#apv-11) は欄がなくてよい。変わったファイルと上がる版から、OK が要る変更と当てはめに照らして要るかどうかを判断し、結果（要る／要らないと理由）をレビュー結果の「その他」に書く
- データベースの変更が [データベースの変更](../docs/development/workflow.md#データベースの変更) の手順を守っていない、RLS を緩めている、は警告以上
- 共通の [個人的なこと（SEC-04）](https://github.com/silmo-yokohama/dev-guideline/blob/v1/rules/secrets.md#sec-04) に当たることが画面やリポジトリに入っている、はクリティカル

## 検査のコマンド

```bash
npm ci --ignore-scripts
npm run test:coverage
```

部品のインストールスクリプトは動かさない。乗っ取られた版が入っていても、レビューの環境で中身が動かないようにするため。

ほかの検査（書式、Lint、型、文書のつながり、ビルド、秘密の混入）は CI が回す。結果は PR の check run で見る。
