# recipe-book

自分用のレシピ帳のウェブアプリ。

- **入れる:** Claude Duet との会話でレシピを読み取り、練って、Supabase に保存する
- **見せる:** Next.js の画面を Vercel に載せる。画面は見るだけ

何を作っているかは [docs/specs/overview.md](docs/specs/overview.md)、使っているサービスと運用は [docs/operations/](docs/operations/environments.md)、文書の一覧は [docs/README.md](docs/README.md) にある。

## 動かし方

Node.js は `.nvmrc` の版を使う。

```bash
npm install
npm run dev
```

`http://localhost:3000` を開く。

## 検査

PR を出すと GitHub Actions が同じものを回す。手元では次の 1 行でまとめて回せる。

```bash
npm run check
```

中身は [docs/development/quality.md](docs/development/quality.md) にある。
