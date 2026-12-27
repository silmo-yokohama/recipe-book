// 仕様: docs/specs/screens.md#ホーム画面に置いたとき
// 仕様: docs/specs/screens.md#ページの題とタブの絵
// サイトの印のおわんを、アイコン用の 1 枚の画像にする。ホーム画面のアイコンと、タブの小さな絵が使う
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { LOGO_BOWL_PATH, LOGO_FOOT_PATH, LOGO_VIEW_BOX } from "@/components/icons";
import { themeColor } from "@/domain/theme";

const STEAM_PATH = "M16 14.5c-2-2.6 2-4 0-6.8M22 13.5c-2-2.6 2-4 0-6.8M28 14.5c-2-2.6 2-4 0-6.8";

/** steam は湯気を描くか。transform は、おわんを画像の中に置く位置と大きさ（印を描く箱の中の座標） */
export function logoImage(
  size: { width: number; height: number },
  { steam, transform }: { steam: boolean; transform: string },
): ImageResponse {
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
        <g transform={transform}>
          {steam && <path d={STEAM_PATH} fill="none" />}
          <path d={LOGO_BOWL_PATH} fill={mustard} />
          <path d={LOGO_FOOT_PATH} fill={mustard} />
        </g>
      </svg>
    </div>,
    size,
  );
}
