import type { NextConfig } from "next";
import { PHOTO_BASE_URL } from "./src/data/supabase";
import { oldPathRedirects } from "./src/domain/paths";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // 料理の写真は Supabase の Storage の公開のバケットからだけ読み、出す大きさに縮めて出す。
  // 写真は描いた時刻の入った新しい場所に置き、同じ場所に上書きしないので、縮めた画像を
  // 31 日使い回しても古い写真は出ない。無料の変換の回数を減らすため、既定の 4 時間から延ばす
  images: {
    remotePatterns: [new URL(`${PHOTO_BASE_URL}/**`)],
    minimumCacheTTL: 2678400,
  },
  // 前の住所（/recipes/… と、絞り込みを付けた /）で開いても、今の住所へ移す
  async redirects() {
    return oldPathRedirects();
  },
  // 誰でも開けるが、検索には出さない。画像などページ以外のファイルにも効かせる
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
