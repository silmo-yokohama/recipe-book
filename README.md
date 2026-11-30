# recipe-book

自分用のレシピのノート。

- 入れる: AI（Muse、Claude）との会話。URL を渡すと、AI が読んで決まった形のファイルに書き写す
- 貯める: このリポジトリ。1 レシピ 1 ファイルの JSON
- 見せる: Next.js の画面を Vercel に載せる。画面は見るだけ

今は置き場所を作っただけの段階で、画面は確認用の 1 ページしかない。

## 動かし方

```bash
npm install
npm run dev
```

`http://localhost:3000` を開く。

## 確認用の置き場所

| 置くもの | 場所 |
|---|---|
| 文字のファイル（`.txt`、`.md`、`.json`） | `verification/` |
| 画像（`.jpg`、`.png`、`.webp`） | `public/verification/` |

main に push すると Vercel が自動で作り直し、確認用の画面に出る。
