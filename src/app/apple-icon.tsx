// 仕様: docs/specs/screens.md#ホーム画面に置いたとき
// ホーム画面に置いたときのアイコン。組み立てのときに 1 枚の画像にする。
// 角は iPhone が丸く切り取るので、地の色を端まで塗る
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { LOGO_BOWL_PATH, LOGO_FOOT_PATH } from "@/components/icons";

// iPhone が使う大きさ（180px 四方）へは、iPhone が縮める
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

/** 画像の中では CSS の変数を読めないので、色の値を globals.css から取り出す。なければ組み立てを止める */
function themeColor(css: string, name: string): string {
  const value = css.match(new RegExp(`--color-${name}: (#[0-9a-f]{6});`))?.[1];
  if (!value) throw new Error(`globals.css に色 ${name} がない`);
  return value;
}

export default function AppleIcon() {
  const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
  const [ink, mustard, paper, tomato] = ["ink", "mustard", "paper", "tomato"].map((name) =>
    themeColor(css, name),
  );
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: mustard }}>
      <svg
        width={size.width}
        height={size.height}
        viewBox="0 0 44 44"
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
          <path d={LOGO_FOOT_PATH} fill={tomato} />
          {/* 帯の端がおわんの線からはみ出さないよう、色、帯、線の順に重ねる */}
          <path d={LOGO_BOWL_PATH} fill={tomato} stroke="none" />
          <path d="M7 24h30v3.2h-30z" fill={paper} stroke="none" />
          <path d={LOGO_BOWL_PATH} fill="none" />
        </g>
      </svg>
    </div>,
    size,
  );
}
