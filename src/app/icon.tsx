// 仕様: docs/specs/screens.md#ページの題とタブの絵
// タブに出る小さな絵。組み立てのときに 1 枚の画像にする。
// 16px ほどまで縮むと湯気の線がつぶれるので、湯気を描かず、おわんを枠いっぱいに置く
import { logoImage } from "./logo-image";

export const size = { width: 96, height: 96 };
export const contentType = "image/png";

export default function Icon() {
  // おわんの真ん中（22, 29）を、箱の真ん中（22, 22）に置いて 1.2 倍にする
  return logoImage(size, {
    steam: false,
    transform: "translate(22 22) scale(1.2) translate(-22 -29)",
  });
}
