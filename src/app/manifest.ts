// 仕様: docs/specs/screens.md#ホーム画面に置いたとき
import type { MetadataRoute } from "next";
import { TOP_PATH } from "@/domain/paths";
import { SITE_NAME } from "@/domain/site";
import { contentType, size } from "./apple-icon";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    start_url: TOP_PATH,
    display: "standalone",
    // apple-icon.tsx が出す画像の住所
    icons: [{ src: "/apple-icon", sizes: `${size.width}x${size.height}`, type: contentType }],
  };
}
