// 仕様: docs/specs/screens.md#一覧
// 下から出る枠を、上のつまみで下へ引いて閉じるときの決まり

/** 枠の高さのこの割合より下まで引いて離したら閉じる */
export const SHEET_CLOSE_RATIO = 0.25;

/** 下へ払ったとみなす速さ（px/ms）。これより速く離したら、引いた距離が短くても閉じる */
export const SHEET_FLICK_SPEED = 0.5;

/** 最後に指が動いてから離すまでがこの時間（ms）より長ければ、払ったのではなく止めてから離したとみなす */
export const SHEET_FLICK_WINDOW_MS = 100;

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

/**
 * 離したときの下向きの速さ（px/ms）。最後に動いたときの速さを、離すまでに止まっていなければそのまま使う。
 * 指を止めると動きの知らせが来ないので、止めてから離したときは 0 とみなす
 */
export function releaseSpeed({
  lastSpeed,
  lastMoveTime,
  releaseTime,
}: {
  lastSpeed: number;
  lastMoveTime: number;
  releaseTime: number;
}): number {
  return releaseTime - lastMoveTime > SHEET_FLICK_WINDOW_MS ? 0 : lastSpeed;
}
