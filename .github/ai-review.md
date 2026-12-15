# AI レビューへの案内（recipe-book）

AI レビューのまとめ役が、共通の手順のあとに読むファイル。このリポジトリだけの前提と観点を書く。共通の手順と全体の流れは [silmo-yokohama/ai-review](https://github.com/silmo-yokohama/ai-review/blob/v1/README.md)、このリポジトリでの使い方は [docs/development/review.md](../docs/development/review.md) にある。

## 先に読む文書

1. [レビューの前提](../docs/development/review-context.md)。技術と版、使う人、安全の前提。当てはまる指摘かどうかは、ここを基準に判断する
2. [AGENTS.md](../AGENTS.md)
3. このリポジトリの [品質の決まり](../docs/development/quality.md)、[変更の進め方](../docs/development/workflow.md)（OK が要る変更の当てはめを含む）、[コードの作り](../docs/specs/architecture.md)
4. 変わったコードの先頭にある `// 仕様:` の行が指す仕様書

## 担当を回すとき

| 担当             | 回すとき                                                                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 汎用             | いつも                                                                                                                                              |
| セキュリティ     | `src/`、`scripts/`、`supabase/`、`.github/`、`package.json`、`package-lock.json`、`.npmrc`、`.gitleaks.toml`、`next.config.ts` のどれかが変わるとき |
| パフォーマンス   | `src/`、`supabase/`、`next.config.ts` のどれかが変わるとき                                                                                          |
| テスト           | `src/` か `scripts/` のコードが変わるとき                                                                                                           |
| リファクタリング | `src/` か `scripts/` のコードが変わるとき                                                                                                           |

## このリポジトリだけの観点

まとめ役が自分で見る。

- 仕様書（`docs/specs/`）には今の仕様だけを書く。仕様が変わるのに仕様書が直っていない、仕様書に過去の仕様が残っている、は警告
- [書く基準](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/docs.md#書く基準) に当たる新しい決定に決定記録（`docs/decisions/`）がない、は警告。書く基準に当たらない手直しで記録がないのはよい。マージ済みの決定記録を書き換えている（誤字と、先頭の `状態` を除く）、も警告
- `src/` のファイルの先頭に `// 仕様:` の行がない、は提案
- PR の本文の「SilMo さんの OK」が、共通の [OK が要る変更](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/approval.md#ok-が要る変更) とこのリポジトリの [当てはめ](../docs/development/workflow.md#ok-が要る変更の当てはめ) に照らして要るのに「要らない」になっている、または書かれていない（ひな形の「要る／要らない:」のまま、または理由がない）、は警告。[Dependabot の PR](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/approval.md#pr-に書くこと) は欄がなくてよい。変わったファイルと上がる版から、OK が要る変更と当てはめに照らして要るかどうかを判断し、結果（要る／要らないと理由）をレビュー結果の「その他」に書く
- データベースの変更が [データベースの変更](../docs/development/workflow.md#データベースの変更) の手順を守っていない、RLS を緩めている、は警告以上
- 共通の [個人的なこと](https://github.com/silmo-yokohama/ai-review/blob/v1/rules/safety.md#個人的なこと) に当たることが画面やリポジトリに入っている、はクリティカル

## 検査のコマンド

```bash
npm ci --ignore-scripts
npm run test:coverage
```

部品のインストールスクリプトは動かさない。乗っ取られた版が入っていても、レビューの環境で中身が動かないようにするため。

ほかの検査（書式、Lint、型、文書のつながり、ビルド、秘密の混入）は CI が回す。結果は PR の check run で見る。
