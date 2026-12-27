// 仕様: docs/specs/screens.md#ホーム画面に置いたとき
// ホーム画面に置いたときのアイコン。組み立てのときに 1 枚の画像にする。
// 角は iPhone が丸く切り取るので、地の色を端まで塗る
import { logoImage } from "./logo-image";

// iPhone が使う大きさ（180px 四方）へは、iPhone が縮める
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function AppleIcon() {
  return logoImage(size, { steam: true, transform: "translate(1.76 1.72) scale(0.92)" });
}
