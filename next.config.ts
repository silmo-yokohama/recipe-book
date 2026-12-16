import type { NextConfig } from "next";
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
