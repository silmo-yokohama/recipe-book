// 仕様: docs/specs/screens.md#ホーム画面に置いたとき
// 仕様: docs/specs/screens.md#ページの題とタブの絵
// ホーム画面のアイコンと、タブの小さな絵（icon.tsx が使う）。組み立てのときに 1 枚の画像にする。
// 角は iPhone が丸く切り取るので、地の色を端まで塗る
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { LOGO_BOWL_PATH, LOGO_FOOT_PATH, LOGO_VIEW_BOX } from "@/components/icons";
import { themeColor } from "@/domain/theme";

// 使う大きさへは、ホーム画面（180px 四方）では iPhone が、タブではブラウザが縮める
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function AppleIcon() {
  const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
  const [ink, mustard, paper] = ["ink", "mustard", "paper"].map((name) => themeColor(css, name));
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: paper }}>
      <svg
        width={size.width}
        height={size.height}
        viewBox={LOGO_VIEW_BOX}
        stroke={ink}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g transform="translate(1.76 1.72) scale(0.92)">
          <path
            d="M16 14.5c-2-2.6 2-4 0-6.8M22 13.5c-2-2.6 2-4 0-6.8M28 14.5c-2-2.6 2-4 0-6.8"
            fill="none"
          />
          <path d={LOGO_BOWL_PATH} fill={mustard} />
          <path d={LOGO_FOOT_PATH} fill={mustard} />
        </g>
      </svg>
    </div>,
    size,
  );
}
