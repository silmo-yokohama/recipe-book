// 仕様: docs/specs/screens.md#一覧
// 下から出る枠を、上のつまみで下へ引いて閉じるときの決まり

/** 枠の高さのこの割合より下まで引いて離したら閉じる */
export const SHEET_CLOSE_RATIO = 0.25;

/** 下へ払ったとみなす速さ（px/ms）。これより速く離したら、引いた距離が短くても閉じる */
export const SHEET_FLICK_SPEED = 0.5;

/** 指を置いた位置から、今の位置までに枠を下げる量（px）。上へは動かさない */
export function sheetOffset(startY: number, currentY: number): number {
  return Math.max(0, currentY - startY);
}

/** つまみを離したときに閉じるか。下げた量（px）、枠の高さ（px）、離す直前の下向きの速さ（px/ms）で決める */
export function shouldCloseSheet({
  offset,
  height,
  speed,
}: {
  offset: number;
  height: number;
  speed: number;
}): boolean {
  if (offset <= 0) return false;
  return offset > height * SHEET_CLOSE_RATIO || speed > SHEET_FLICK_SPEED;
}
