// 仕様: docs/specs/architecture.md#層の分け方
// 部品どうしで同じにする見た目。太い枠、影、押したときの動きはここで決め、部品はこれを使う。

/** 太い枠 */
export const BORDER = "border-2 border-ink";

/** 押すと影の方へ沈む動き。影の大きさは部品ごとに足す */
export const PRESSABLE =
  "transition-[translate,box-shadow] duration-75 active:translate-x-0.5 active:translate-y-0.5 active:shadow-pop-1";

/** 押したままの状態（選んでいるチップなど）。押したときの動きと同じ見た目にする */
export const PRESSED = "translate-x-0.5 translate-y-0.5 shadow-pop-1";

/** 小さい札（食材の候補、タグ）の形 */
export const SMALL_CHIP_SHAPE = "h-9.5 rounded-[19px] px-3.5";

/** 見出しの文字 */
export const HEADING = "font-heading font-extrabold";
