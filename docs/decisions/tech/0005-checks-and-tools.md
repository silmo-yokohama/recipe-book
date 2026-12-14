---
状態: 決定
日付: 2026-12-13
変えた記録: なし
---

# 0005. 自動の検査と、そのための道具

## 背景

アプリの変更を安全に保つため、PR を出したときに自動で検査を走らせたい。検査の道具は、保守の手間が少なく、Next.js と TypeScript でよく使われるものにしたい。費用はかけない。

## 決定

PR と main への push のたびに、GitHub Actions で次を走らせる。中身は [品質の決まり](../../development/quality.md) にある。

- **書式:** Prettier
- **リンター:** ESLint（Next.js が用意する設定）
- **型:** TypeScript（`next typegen` のあとに `tsc --noEmit`）
- **単体テスト:** Vitest
- **文書のつながり:** `scripts/check-doc-links.mjs`（このリポジトリで作った）
- **ビルド:** `next build`
- **秘密の混入:** gitleaks
- **部品の更新:** Dependabot が週に 1 回 PR を出す

E2E（ブラウザで画面を動かす検査）は、画面ができる手順 5 で、するかしないかを決める。

部品の版は `.npmrc` の `save-exact` で固定し、更新は Dependabot の PR で行う。

## ほかの案

- **Jest:** よく使われるが、TypeScript と ESM の設定が増える。Vitest は設定が少なく速い
- **Biome（書式とリンターを 1 つで）:** 速いが、Next.js の ESLint の設定をそのまま使えない
- **E2E を今から入れる:** 画面がまだないので、確かめる対象がない

## 結果

- 検査はすべて無料の範囲で動く（非公開のリポジトリの GitHub Actions は、無料の契約で月 2,000 分まで）
- 検査が通ることはマージの条件だが、GitHub では強制できない（[0003](../review/0003-pr-and-ai-review.md)）
